# Submission contents

## Links (fill in before sending)
- **Live product:** `[EDIT: https://<your-service>.onrender.com]`
- **Walkthrough video:** `[EDIT: unlisted Loom/YouTube URL]` (also in `WALKTHROUGH_URL.txt`)

## Test accounts (seeded on first start)
| User | Email | Password |
|---|---|---|
| Alice | alice@example.com | password123 |
| Bob | bob@example.com | password123 |
| Carol | carol@example.com | password123 |

Suggested review path: log in as Alice → share "Welcome to Docs" with Carol as *Can view* → log in as Carol (read-only) → log in as Bob (can edit). Import any `.md`/`.txt`/`.docx` from the dashboard.

## Files included
| Path | What it is |
|---|---|
| `server/` | Express + Mongoose API, tests |
| `client/` | React (Vite) app |
| `README.md` | Features, local setup/run, API, tests |
| `ARCHITECTURE.md` | Architecture note: priorities, trade-offs, scope cuts |
| `AI_WORKFLOW.md` | AI workflow note |
| `DEPLOYMENT.md`, `render.yaml` | Free deployment path (Render + Atlas) |
| `SUBMISSION.md` | This file |
| `WALKTHROUGH_URL.txt` | Video link |
| `screenshots/` | `[EDIT: add 3-4 screenshots: dashboard, editor, share dialog, shared-with-me]` |

## Status by requirement
| Requirement | Status |
|---|---|
| 1. Create / rename / edit / save / reopen + bold, italic, underline, headings, lists | Working |
| 2. File upload | Working: `.txt`, `.md`, `.docx` → new editable document (2 MB max) |
| 3. Sharing (owner, grant access, owned vs shared) | Working, with editor/viewer roles |
| 4. Persistence | Working (MongoDB) |
| 5. Validation, errors, tests, setup docs, architecture note | Done. Integration tests need an in-memory MongoDB download on first run |
| Deployment | `[EDIT: done / not yet]`; steps in `DEPLOYMENT.md` |

## Partial / not built
- Real-time collaboration (last-write-wins saves), images/tables/links in import, invite by email for non-users, version history, export.
- Next 2-4 hours: optimistic concurrency, version history, export, auth hardening (details in `ARCHITECTURE.md`).
