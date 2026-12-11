# Deployment (free): Render + MongoDB Atlas

The server serves the built React app, so there is **one service and one URL**.

## 1. Database: MongoDB Atlas (free M0)
1. Create a free cluster at https://www.mongodb.com/cloud/atlas.
2. Database Access → add a user (username + password).
3. Network Access → allow `0.0.0.0/0` (Render free tier has no fixed IP).
4. Connect → Drivers → copy the connection string, e.g.
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/docs-app?retryWrites=true&w=majority`

## 2. Web service: Render
1. Push this repo to GitHub.
2. Render → New → **Blueprint** → select the repo (it reads `render.yaml`).
   Or New → Web Service with: Build `npm run build`, Start `npm start`, health check `/api/health`.
3. Set environment variables: `MONGO_URI` (from step 1), `JWT_SECRET` (any long random string; Blueprint generates one), `NODE_ENV=production`, `SEED_USERS=true`.
4. Deploy. Open `https://<your-service>.onrender.com`, log in as `alice@example.com` / `password123`.

Notes
- Render's free tier sleeps after inactivity; the first request can take ~30-60 s. Open the URL once before sharing it.
- Demo users have a public password. Set `SEED_USERS=false` after first start if the deployment is not just a demo.
- Alternatives: Railway/Fly.io (same env vars), or Vercel/Netlify for `client/` plus the API elsewhere (then set `VITE_API_URL` at build time).
