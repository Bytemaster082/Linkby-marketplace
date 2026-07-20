/**
 * Local file storage for product images.
 *
 * In production this would be S3 (or similar) with CDN delivery, but
 * for local development writing to disk is perfectly adequate.  The
 * Express static middleware serves the `uploads/` directory so images
 * are accessible via `/uploads/<filename>`.
 */
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

// Ensure the uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/** Allowed MIME types for uploaded images */
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Max file size: 5 MB */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Save a buffer as an image file on disk.
 * Returns the public URL path (e.g. "/uploads/abc123.jpg").
 */
export function saveImage(
  buffer: Buffer,
  mimeType: string,
): string {
  if (!ALLOWED_TYPES.includes(mimeType)) {
    throw new Error(`Unsupported image type: ${mimeType}. Allowed: ${ALLOWED_TYPES.join(', ')}`);
  }

  const ext = mimeType.split('/')[1];
  const filename = `${crypto.randomUUID()}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, buffer);
  return `/uploads/${filename}`;
}