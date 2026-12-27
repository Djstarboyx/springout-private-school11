import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOADS_DIR } from './db.ts';
import type { MediaType } from '../src/types/cms.ts';

interface AllowedFormat {
  ext: string;
  mediaType: MediaType;
  mimes: string[];
}

const ALLOWED_FORMATS: AllowedFormat[] = [
  { ext: '.png', mediaType: 'image', mimes: ['image/png'] },
  { ext: '.jpg', mediaType: 'image', mimes: ['image/jpeg', 'image/jpg'] },
  { ext: '.webp', mediaType: 'image', mimes: ['image/webp'] },
  { ext: '.gif', mediaType: 'image', mimes: ['image/gif'] },
  { ext: '.mp4', mediaType: 'video', mimes: ['video/mp4'] },
  { ext: '.webm', mediaType: 'video', mimes: ['video/webm'] },
  { ext: '.mov', mediaType: 'video', mimes: ['video/quicktime'] },
  { ext: '.pdf', mediaType: 'document', mimes: ['application/pdf'] },
  {
    ext: '.docx',
    mediaType: 'document',
    mimes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
  { ext: '.txt', mediaType: 'document', mimes: ['text/plain'] },
];

export function detectFileFormat(buffer: Buffer, declaredMime: string, originalName: string): AllowedFormat | null {
  if (!buffer || buffer.length === 0) return null;

  // PNG: 89 50 4E 47
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return ALLOWED_FORMATS[0];
  }
  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return ALLOWED_FORMATS[1];
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return ALLOWED_FORMATS[2];
  }
  // GIF: GIF87a or GIF89a
  if (buffer.length >= 6 && (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' || buffer.subarray(0, 6).toString('ascii') === 'GIF89a')) {
    return ALLOWED_FORMATS[3];
  }
  // MP4 / MOV: ....ftyp
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand.startsWith('qt') || declaredMime === 'video/quicktime' || originalName.toLowerCase().endsWith('.mov')) {
      return ALLOWED_FORMATS[6];
    }
    return ALLOWED_FORMATS[4];
  }
  // WEBM: 1A 45 DF A3
  if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return ALLOWED_FORMATS[5];
  }
  // PDF: %PDF-
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return ALLOWED_FORMATS[7];
  }
  // DOCX (ZIP): PK\x03\x04
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04 &&
    originalName.toLowerCase().endsWith('.docx')
  ) {
    return ALLOWED_FORMATS[8];
  }
  // Plain text (strictly no HTML tags if text/plain)
  if (declaredMime === 'text/plain' && originalName.toLowerCase().endsWith('.txt')) {
    const sample = buffer.subarray(0, 512).toString('utf8');
    if (!/<script|<html|<!doctype/i.test(sample)) {
      return ALLOWED_FORMATS[9];
    }
  }

  return null;
}

export function safeResolveUploadPath(filename: string): string | null {
  const sanitized = path.basename(filename);
  if (!sanitized || sanitized === '.' || sanitized === '..') return null;
  const resolved = path.resolve(UPLOADS_DIR, sanitized);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

export function saveUploadedBuffer(
  buffer: Buffer,
  declaredMime: string,
  originalName: string
): { filename: string; url: string; mimeType: string; mediaType: MediaType; sizeBytes: number } {
  const detected = detectFileFormat(buffer, declaredMime, originalName);
  if (!detected) {
    throw new Error(
      'Unsupported or invalid file format. Allowed: PNG, JPG, WebP, GIF, MP4, WebM, MOV, PDF, DOCX, TXT.'
    );
  }

  const safeFilename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${detected.ext}`;
  const targetPath = safeResolveUploadPath(safeFilename);
  if (!targetPath) {
    throw new Error('Invalid upload target path.');
  }

  fs.writeFileSync(targetPath, buffer);

  return {
    filename: safeFilename,
    url: `/uploads/${safeFilename}`,
    mimeType: detected.mimes[0],
    mediaType: detected.mediaType,
    sizeBytes: buffer.length,
  };
}
