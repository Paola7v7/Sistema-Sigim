import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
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

  it('guarda y lee en disco local cuando no hay credenciales de Supabase', async () => {
    const storage = await import('./evidence-storage.js')
    const buffer = Buffer.from('png-data')
    const key = await storage.saveEvidenceFile({ buffer, mimetype: 'image/png' })
    expect(key).toMatch(/^evidence\/[0-9a-f-]+\.png$/)
    await expect(storage.readEvidenceFile(key)).resolves.toEqual(buffer)
  })

  it('rechaza claves fuera del directorio de uploads en modo local', async () => {
    const storage = await import('./evidence-storage.js')
    await expect(storage.readEvidenceFile('../secret.txt')).resolves.toBeNull()
  })

  it('sube y descarga desde Supabase Storage cuando está configurado', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    process.env.SUPABASE_EVIDENCE_BUCKET = 'evidence-test'
    upload.mockResolvedValue({ data: { path: 'x' }, error: null })
    download.mockResolvedValue({
      data: new Blob([Buffer.from('jpg-data')]),
      error: null,
    })
    const storage = await import('./evidence-storage.js')
    const buffer = Buffer.from('jpg-data')
    const key = await storage.saveEvidenceFile({ buffer, mimetype: 'image/jpeg' })
    expect(key).toMatch(/^evidence\/[0-9a-f-]+\.jpg$/)
    expect(upload).toHaveBeenCalledWith(key, buffer, {
      contentType: 'image/jpeg',
    })
    await expect(storage.readEvidenceFile(key)).resolves.toEqual(buffer)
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
      storage.saveEvidenceFile({ buffer: Buffer.from('x'), mimetype: 'image/png' }),
    ).rejects.toThrow('bucket not found')
  })
})
