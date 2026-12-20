import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { upload, download, remove } = vi.hoisted(() => ({
  upload: vi.fn(),
  download: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    storage: { from: vi.fn(() => ({ upload, download, remove })) },
  })),
}))

const ENV_KEYS = [
  'UPLOAD_DIR',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_EVIDENCE_BUCKET',
] as const

async function createImage(width = 3000, height = 2000): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 30, b: 30 },
    },
  })
    .jpeg()
    .toBuffer()
}

describe('evidence-storage', () => {
  const originalEnv: Record<string, string | undefined> = {}
  let uploadDir: string

  beforeEach(() => {
    for (const key of ENV_KEYS) originalEnv[key] = process.env[key]
    vi.resetModules()
    upload.mockReset()
    download.mockReset()
    remove.mockReset()
    uploadDir = mkdtempSync(path.join(tmpdir(), 'sigim-evidence-'))
    process.env.UPLOAD_DIR = uploadDir
    delete process.env.SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    delete process.env.SUPABASE_EVIDENCE_BUCKET
  })

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (originalEnv[key] === undefined) delete process.env[key]
      else process.env[key] = originalEnv[key]
    }
    rmSync(uploadDir, { recursive: true, force: true })
  })

  it('optimiza la imagen a WebP redimensionado antes de guardarla', async () => {
    const storage = await import('./evidence-storage.js')
    const original = await createImage()
    const stored = await storage.saveEvidenceFile({
      buffer: original,
      mimetype: 'image/jpeg',
    })
    expect(stored.fileKey).toMatch(/^evidence\/[0-9a-f-]+\.webp$/)
    expect(stored.mimeType).toBe('image/webp')
    const saved = await storage.readEvidenceFile(stored.fileKey)
    expect(saved).not.toBeNull()
    const metadata = await sharp(saved!).metadata()
    expect(metadata.format).toBe('webp')
    expect(metadata.width).toBeLessThanOrEqual(1920)
    expect(saved!.length).toBeLessThan(original.length)
    expect(stored.sizeBytes).toBe(saved!.length)
  })

  it('rechaza claves fuera del directorio de uploads en modo local', async () => {
    const storage = await import('./evidence-storage.js')
    await expect(storage.readEvidenceFile('../secret.txt')).resolves.toBeNull()
  })

  it('rechaza un archivo que no es una imagen válida', async () => {
    const storage = await import('./evidence-storage.js')
    await expect(
      storage.saveEvidenceFile({
        buffer: Buffer.from('no soy una imagen'),
        mimetype: 'image/png',
      }),
    ).rejects.toThrow('no es válida')
  })

  it('sube y descarga desde Supabase Storage cuando está configurado', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    process.env.SUPABASE_EVIDENCE_BUCKET = 'evidence-test'
    upload.mockResolvedValue({ data: { path: 'x' }, error: null })
    download.mockResolvedValue({
      data: new Blob([Buffer.from('webp-data')]),
      error: null,
    })
    const storage = await import('./evidence-storage.js')
    const stored = await storage.saveEvidenceFile({
      buffer: await createImage(100, 100),
      mimetype: 'image/png',
    })
    expect(stored.fileKey).toMatch(/^evidence\/[0-9a-f-]+\.webp$/)
    expect(upload).toHaveBeenCalledWith(stored.fileKey, expect.any(Buffer), {
      contentType: 'image/webp',
    })
    await expect(storage.readEvidenceFile(stored.fileKey)).resolves.toEqual(
      Buffer.from('webp-data'),
    )
  })

  it('propaga el error si la subida a Supabase falla', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    upload.mockResolvedValue({
      data: null,
      error: { message: 'bucket not found' },
    })
    const storage = await import('./evidence-storage.js')
    await expect(
      storage.saveEvidenceFile({
        buffer: await createImage(100, 100),
        mimetype: 'image/png',
      }),
    ).rejects.toThrow('bucket not found')
  })
})
