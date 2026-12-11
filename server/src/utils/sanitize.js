import sanitizeHtml from 'sanitize-html';

export const cleanContent = (html = '') =>
  sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'h1', 'h2', 'h3', 'strong', 'em', 'u', 'ul', 'ol', 'li'],
    allowedAttributes: {},
  });
