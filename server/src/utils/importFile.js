import path from 'path';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { cleanContent } from './sanitize.js';

export const SUPPORTED_EXTENSIONS = ['.txt', '.md', '.markdown', '.docx'];

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function isSupported(filename = '') {
  return SUPPORTED_EXTENSIONS.includes(path.extname(filename).toLowerCase());
}

export function textToHtml(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

// Converts an uploaded file to sanitized editor HTML + a title taken from the filename.
export async function fileToDocument({ originalname, buffer }) {
  const ext = path.extname(originalname).toLowerCase();
  const title = path.basename(originalname, path.extname(originalname)).slice(0, 150) || 'Imported document';
  let html;

  if (ext === '.txt') {
    html = textToHtml(buffer.toString('utf8'));
  } else if (ext === '.md' || ext === '.markdown') {
    html = marked.parse(buffer.toString('utf8'), { async: false });
  } else if (ext === '.docx') {
    const result = await mammoth.convertToHtml({ buffer });
    html = result.value;
  } else {
    const err = new Error(`Unsupported file type. Allowed: ${SUPPORTED_EXTENSIONS.join(', ')}`);
    err.status = 400;
    throw err;
  }
  return { title, content: cleanContent(html) };
}
