# Architecture note

## Shape
Single repo, two packages. **React (Vite) SPA** talks JSON over REST to an **Express API** backed by **MongoDB (Mongoose)**. In production the API also serves the built SPA, so there is one deployable and no CORS/config surface.

## What I prioritised, and why
1. **The editing loop.** Tiptap (ProseMirror) gives real rich text with keyboard shortcuts and undo/redo instead of hand-rolled `contentEditable`. Content is stored as HTML, so formatting round-trips exactly and import (markdown/docx → HTML) reuses the same path as editing.
2. **Access logic on the server, in one place.** Every document route goes through `loadWithAccess(req, res, need)` in `documentController.js`: it computes the caller's role (`owner | editor | viewer`) and compares it with the required level. The UI hides controls by role, but the server is the authority.
   - No access at all → **404** (don't reveal that a document exists). Known but insufficient role → **403**.
   - Only owners see the `sharedWith` list and can share, unshare or delete.
3. **Simple, inspectable sharing model.** `Document.owner` + `Document.sharedWith: [{ user, role }]`. Sharing by email to an existing user; re-sharing updates the role. Chosen over a separate ACL collection because the scope is one-document-to-few-users and it keeps queries to one indexed `$or`.
4. **Import as a product feature, not a demo.** One endpoint turns `.txt`, `.md` or `.docx` into a new owned document. Supported types and the 2 MB limit are shown in the UI and enforced server-side (extension check, multer size limit). Output always passes through the sanitiser.
5. **Safe by default.** Content is sanitised with an allow-list (`p, br, h1-h3, strong, em, u, ul, ol, li`, no attributes) on every write path (save and import), so shared documents can't carry script into another user's browser. Passwords are bcrypt-hashed; JWTs expire in 7 days; helmet, body-size limits and consistent error shapes are on.

## Auth
Deliberately lightweight: email + password, JWT in `localStorage`, seeded demo users so reviewers can test sharing immediately. The auth middleware verifies the token only (no DB hit); user identity in documents is by id.

## Autosave
Debounced 1.5 s save of full HTML, manual save, status indicator, `beforeunload` warning and a flush on route change. Initial content load is not treated as an edit.

## Testing
- `tests/unit.test.js` (no database): auth guard, id validation, upload rejection, file conversion, sanitiser.
- `tests/api.test.js` (in-memory MongoDB): register/login, document lifecycle, import, and the sharing matrix (no-access 404, editor can edit but not delete/share, viewer read-only, validation, revoke).

## Deliberately not built (scope cuts)
- **Real-time collaboration / conflict handling.** Saves are last-write-wins on the whole document. Two people editing at once can overwrite each other. Next step: Yjs + Tiptap collaboration, or at minimum an `updatedAt` precondition (optimistic concurrency).
- **Rich import fidelity.** Images, tables and links in `.docx`/`.md` are dropped because the editor schema and sanitiser don't allow them yet. No PDF import.
- **Invitations for people without accounts**, email notifications, link sharing.
- **Version history, comments, export.** Content-as-HTML makes export and snapshots straightforward to add.
- **Production auth hardening:** refresh tokens, httpOnly cookies, rate limiting, email verification.

## With another 2-4 hours
1. Optimistic concurrency + "someone else edited" notice (1 h).
2. Version history: snapshot on explicit save, restore (1.5 h).
3. Export to Markdown/PDF; keep links and images through import (1 h).
4. Rate limiting and httpOnly-cookie sessions (0.5 h).
