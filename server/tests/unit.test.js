// Tests that need no database.
import request from 'supertest';
import app from '../src/app.js';
import { textToHtml, fileToDocument, isSupported } from '../src/utils/importFile.js';
import { cleanContent } from '../src/utils/sanitize.js';
import { tokenFor } from './helpers.js';

describe('auth guard', () => {
  test('documents require a token', async () => {
    const res = await request(app).get('/api/documents');
    expect(res.status).toBe(401);
  });
  test('rejects a bad token', async () => {
    const res = await request(app).get('/api/documents').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });
  test('invalid document id returns 400', async () => {
    const res = await request(app).get('/api/documents/not-an-id').set('Authorization', `Bearer ${tokenFor()}`);
    expect(res.status).toBe(400);
  });
  test('import without a file returns 400', async () => {
    const res = await request(app).post('/api/documents/import').set('Authorization', `Bearer ${tokenFor()}`);
    expect(res.status).toBe(400);
  });
  test('import rejects unsupported file types', async () => {
    const res = await request(app)
      .post('/api/documents/import')
      .set('Authorization', `Bearer ${tokenFor()}`)
      .attach('file', Buffer.from('x'), 'malware.exe');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Unsupported/);
  });
  test('register validates input', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123456' });
    expect(res.status).toBe(400);
  });
});

describe('file import conversion', () => {
  test('txt becomes paragraphs and escapes HTML', () => {
    expect(textToHtml('Hello <b>\n\nSecond\nline')).toBe('<p>Hello &lt;b&gt;</p><p>Second<br>line</p>');
  });
  test('markdown becomes headings, bold and lists', async () => {
    const { title, content } = await fileToDocument({
      originalname: 'notes.md',
      buffer: Buffer.from('# Title\n\nSome **bold** text\n\n- a\n- b\n'),
    });
    expect(title).toBe('notes');
    expect(content).toContain('<h1>Title</h1>');
    expect(content).toContain('<strong>bold</strong>');
    expect(content).toContain('<li>a</li>');
  });
  test('markdown cannot smuggle scripts', async () => {
    const { content } = await fileToDocument({
      originalname: 'x.md',
      buffer: Buffer.from('<script>alert(1)</script>\n\nok'),
    });
    expect(content).not.toContain('script');
  });
  test('supported extension check', () => {
    expect(isSupported('a.DOCX')).toBe(true);
    expect(isSupported('a.pdf')).toBe(false);
  });
});

test('sanitizer keeps allowed formatting only', () => {
  expect(cleanContent('<p onclick="x()"><u>a</u><img src=x></p>')).toBe('<p><u>a</u></p>');
});
