import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { FilesInterceptor } from '@nestjs/platform-express'
import { BadRequestException } from '@nestjs/common'

export const UPLOADS_ROOT = path.resolve(process.env.UPLOAD_DIR ?? 'uploads')
export const EVIDENCE_DIR = path.join(UPLOADS_ROOT, 'evidence')

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

type NestMulterOptions = NonNullable<Parameters<typeof FilesInterceptor>[2]>

/**
 * Secure evidence storage: random filenames, private directory
 * (never statically served), mime whitelist and size limits.
 */
export const evidenceMulterOptions: NestMulterOptions = {
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      mkdirSync(EVIDENCE_DIR, { recursive: true })
      callback(null, EVIDENCE_DIR)
    },
    filename: (_req, file, callback) => {
      const extension = EXTENSIONS[file.mimetype] ?? ''
      callback(null, `${randomUUID()}${extension}`)
    },
  }),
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
