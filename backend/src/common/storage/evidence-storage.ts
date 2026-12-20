import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { FilesInterceptor } from '@nestjs/platform-express'
import { BadRequestException } from '@nestjs/common'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const UPLOADS_ROOT = path.resolve(process.env.UPLOAD_DIR ?? 'uploads')

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

type NestMulterOptions = NonNullable<Parameters<typeof FilesInterceptor>[2]>

/**
 * Secure evidence upload: mime whitelist and size limits.
 * Files are held in memory; persistence goes through saveEvidenceFile
 * (Supabase Storage when configured, local disk otherwise).
 */
export const evidenceMulterOptions: NestMulterOptions = {
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      callback(
        new BadRequestException('Solo se permiten imágenes JPEG, PNG o WebP'),
        false,
      )
      return
    }
    callback(null, true)
  },
}

export interface UploadedEvidenceFile {
  buffer: Buffer
  mimetype: string
}

let cachedClient: SupabaseClient | null = null

/** Supabase Storage client when configured; null means local disk mode. */
function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  cachedClient ??= createClient(url, key, {
    auth: { persistSession: false },
  })
  return cachedClient
}

function evidenceBucket(): string {
  return process.env.SUPABASE_EVIDENCE_BUCKET ?? 'evidence'
}

function evidenceObjectKey(mimetype: string): string {
  return `evidence/${randomUUID()}${EXTENSIONS[mimetype] ?? ''}`
}

/**
 * Persists one evidence file and returns its storage key.
 * Uses Supabase Storage when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set,
 * otherwise the local uploads directory (development only).
 */
export async function saveEvidenceFile(
  file: UploadedEvidenceFile,
): Promise<string> {
  const key = evidenceObjectKey(file.mimetype)
  const supabase = getSupabaseClient()
  if (!supabase) {
    const absolutePath = path.resolve(UPLOADS_ROOT, key)
    mkdirSync(path.dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, file.buffer)
    return key
  }
  const { error } = await supabase.storage
    .from(evidenceBucket())
    .upload(key, file.buffer, { contentType: file.mimetype })
  if (error) throw new Error(`No se pudo subir la evidencia: ${error.message}`)
  return key
}

/** Reads an evidence file by key; null when it does not exist. */
export async function readEvidenceFile(
  fileKey: string,
): Promise<Buffer | null> {
  const supabase = getSupabaseClient()
  if (supabase) {
    const { data, error } = await supabase.storage
      .from(evidenceBucket())
      .download(fileKey)
    if (error || !data) return null
    return Buffer.from(await data.arrayBuffer())
  }
  const absolutePath = path.resolve(UPLOADS_ROOT, fileKey)
  if (
    !absolutePath.startsWith(UPLOADS_ROOT + path.sep) ||
    !existsSync(absolutePath)
  ) {
    return null
  }
  return readFileSync(absolutePath)
}

/** Best-effort removal of evidence stored for an operation that failed. */
export async function deleteEvidenceFiles(fileKeys: string[]): Promise<void> {
  if (fileKeys.length === 0) return
  const supabase = getSupabaseClient()
  if (supabase) {
    try {
      await supabase.storage.from(evidenceBucket()).remove(fileKeys)
    } catch {
      // Best effort: orphaned objects are harmless.
    }
    return
  }
  for (const key of fileKeys) {
    const absolutePath = path.resolve(UPLOADS_ROOT, key)
    if (absolutePath.startsWith(UPLOADS_ROOT + path.sep)) {
      rmSync(absolutePath, { force: true })
    }
  }
}
