# AI-native workflow note

> **[EDIT BEFORE SUBMITTING]** This draft states what happened in the build of this codebase. Replace or extend anything marked **[EDIT]** with your own experience so it is accurate in your voice.

## Tools used
- **Claude (Anthropic, chat interface)**: planned the feature split, generated the code for server, client, tests and docs, and ran build/test commands in a sandbox. **[EDIT: add any other tools, e.g. Cursor, Copilot, ChatGPT.]**

## Where AI materially sped me up
- Turning the open-ended brief into an ordered build plan (documents → editor → persistence → upload → sharing → deploy).
- Boilerplate-heavy work: Express/Mongoose routes, axios layer, Tiptap toolbar, dialogs, CSS.
- Writing the permission test matrix (owner/editor/viewer/no-access) quickly, which would have been tedious by hand.
- Drafting deployment config (`render.yaml`) and written deliverables.

## What I changed or rejected
- **Pinned `sanitize-html` to 2.13.0.** The generated `^2.13.0` resolved to a version that pulls an ESM-only `htmlparser2`, which crashed Jest (`Must use import to load ES Module`). Found by running the tests, not by reading code.
- **Jest config** needed `--experimental-vm-modules` for ES-module imports.
- **Chose 404 vs 403 deliberately** for access failures (404 when you have no access, so existence is not leaked) instead of a blanket 403.
- **Kept scope tight.** Rejected adding real-time collaboration and PDF import; documented them as cuts instead.
- **[EDIT: list anything else you changed, e.g. UI copy, styling, naming, or generated code you rewrote.]**

## How correctness, UX and reliability were checked
Verified in the build environment:
- Client production build succeeds (`vite build`).
- DB-free test suite passes: 11 tests covering auth guard, id validation, upload rejection, markdown/txt conversion, script stripping and the sanitiser.

**Not verified in the build environment (honest gap):** the sandbox had no MongoDB binary and no route to download one, so `tests/api.test.js` (sharing/permission matrix) and a full click-through were **not run there**.

**[EDIT: complete this section after you run them yourself]**
- [ ] `npm test` in `server/` passes locally.
- [ ] Manually walked the sharing flow as Alice → Carol (view) and Bob (edit).
- [ ] Imported one `.md`, `.txt` and `.docx` file and checked formatting.
- [ ] Tried the deployed URL from a private/incognito window.
- [ ] Checked mobile width and keyboard navigation of the toolbar.
