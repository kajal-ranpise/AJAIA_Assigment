# Docs: a small collaborative document editor

React + Node/Express + MongoDB. Create and edit rich-text documents, import files, and share documents with other users.

**Live demo:** see `SUBMISSION.md` · **Demo logins:** `alice@example.com`, `bob@example.com`, `carol@example.com`, password `password123`

## Features
| Area | What works |
|---|---|
| Documents | Create, rename, edit, autosave (1.5 s) + manual save (Ctrl/Cmd+S), reopen, delete (owner only) |
| Formatting | Bold, italic, underline, headings 1-3, bulleted and numbered lists, undo/redo (Tiptap) |
| File upload | **Import `.txt`, `.md`, `.markdown`, `.docx` (max 2 MB)** into a new editable document. Limits are stated in the UI. |
| Sharing | Owner shares by email as **Can edit** or **Can view**; change or revoke access; dashboard has "My documents" and "Shared with me" tabs with badges; viewers get a read-only editor |
| Auth | Email + password login (bcrypt, JWT), sign-up, seeded demo users |
| Quality | Input validation, consistent JSON errors, HTML sanitisation, automated tests |

## Run locally
Requires Node 18+ and MongoDB (local, or a free Atlas M0 cluster).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGO_URI if not local
npm install
npm run dev                 # http://localhost:5000  (seeds demo users on first start)

# 2. Web app (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```

### Try the sharing flow (2 minutes)
1. Log in as **Alice**, open "Welcome to Docs" (already shared with Bob), or create a document.
2. Click **Share**, enter `carol@example.com`, choose **Can view**.
3. Log out, log in as **Carol**: the document is under **Shared with me**, opens read-only.
4. Log in as **Bob**: edit the Welcome doc; changes persist and Alice sees them after refresh.

### Try file import
Dashboard → **Import file** → choose a `.md`, `.txt` or `.docx`. Headings, bold/italic, lists survive; images, tables and links are dropped (see limitations).

## Tests
```bash
cd server
npm run test:unit   # no database needed: auth guard, validation, file conversion, sanitiser
npm test            # everything, including API/sharing/permission tests (downloads an in-memory MongoDB on first run)
```

## Deploy
See `DEPLOYMENT.md` (Render free web service + MongoDB Atlas free tier; one URL serves both API and UI).

## Project layout
```
server/src
  app.js, index.js, seed.js
  models/       User, Document (owner + sharedWith[{user, role}])
  controllers/  authController, documentController (access checks live here)
  routes/       auth, documents
  middleware/   auth (JWT), validateId, errorHandler
  utils/        importFile (txt/md/docx -> HTML), sanitize
server/tests    unit.test.js (no DB), api.test.js (integration)
client/src
  api/ context/ components/ pages/ hooks/
```

## API
All `/api/documents*` routes need `Authorization: Bearer <token>`.

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | /api/auth/register, /api/auth/login | public | returns `{ token, user }` |
| GET | /api/auth/me | any | |
| GET | /api/documents | any | owned + shared, each with `role` |
| POST | /api/documents | any | creates an owned document |
| POST | /api/documents/import | any | multipart field `file` |
| GET | /api/documents/:id | owner / editor / viewer | |
| PATCH | /api/documents/:id | owner / editor | title and/or content |
| DELETE | /api/documents/:id | owner | |
| POST | /api/documents/:id/share | owner | `{ email, role: "editor"\|"viewer" }` |
| DELETE | /api/documents/:id/share/:userId | owner | |

Errors: `{ "message": "..." }` with 400 (validation), 401 (no/invalid token), 403 (role too low), 404 (not found *or* no access), 409, 413, 422.

## Known limitations
See `ARCHITECTURE.md` ("Deliberately not built") and `SUBMISSION.md`.
