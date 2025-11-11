# API Service

This folder contains the small Express-based API and EJS views used by the project.

Overview
--------
- `server.js` — Express server that mounts routes and renders EJS templates.
- `routes/` — API route handlers (including `e621.js`, `admin.js`, `u18.js`, `rule34.js`, etc.).
- `views/` — EJS view templates used by the web UI.
- `public/` — static assets (CSS, client JS, images).

Key endpoints
-------------
- `GET /e621/posts?tags=...&limit=...&page=...` — JSON proxy to e621 posts. Query params:
  - `tags` (required) — e621 search tags (e.g. `rating:explicit black_hair`).
  - `limit` — number of posts to request (server caps to allowed maximum).
  - `page` — page number.
- `GET /e621` — render the EJS search view (accepts same query params and renders results).
- `GET/POST /admin` — admin UI to save e621 credentials (uses secure storage when available).
- `GET/POST /u18` — parser UI that extracts image URLs from HTML or a target page.

Authentication / credentials
----------------------------
- The API will use Basic Auth for private e621 access when credentials are provided.
- Credentials can be provided via:
  - Request headers: `X-E621-USER` and `X-E621-KEY` (per-request override).
  - Environment variables: `E621_USERNAME` and `E621_API_KEY`.
  - Stored securely via OS keychain using `keytar` (the admin UI stores/retrieves creds when available).
- Keytar is optional — code falls back to environment variables when keytar is not installed or available.

Environment variables
---------------------
- `PORT` — port the API listens on (default in `server.js` is 3000).
- `E621_USER_AGENT` — required by e621; set to a descriptive string (e.g. `MyBot/1.0 (contact: you@example.com)`).
- `E621_USERNAME` / `E621_API_KEY` — optional Basic Auth credentials if you prefer env-based creds.
- `SESSION_SECRET` — secret used by `express-session` for admin authentication/session.
- `KEYTAR_SERVICE` / `KEYTAR_ACCOUNT` — optional overrides for secure storage keys.

Running locally
---------------
1. Install dependencies:

   ```powershell
   cd API
   npm install
   ```

2. Start the server for development (nodemon is included as a dev dependency):

   ```powershell
   # dev (restarts on changes)
   npx nodemon --watch . --ext js,ejs --exec node server.js

   # or run directly
   node server.js
   ```

Docker (development & production)
--------------------------------
- `Dockerfile` is a production-oriented build (installs production deps, suitable for deployments).
- `Dockerfile.dev` is a development image that installs devDependencies and runs `nodemon` so the container reloads on file changes.
- `docker-compose.yml` and `docker-compose.override.yml` are provided at the repository root and will build both the `api` and `bot` services. For dev run:

  ```powershell
  docker compose up --build
  ```

Notes about hot-reload and volumes
---------------------------------
- The `override` compose file is configured to build the `Dockerfile.dev` and mount the `API` source into the container. The dev Dockerfile includes `nodemon` so changes to JS/EJS files restart the server.
- A container-local `/usr/src/app/node_modules` is used to avoid host/container native binary issues (especially on Windows).

Healthcheck
-----------
- The image includes a healthcheck (curl to `/`) used by `docker-compose` to detect container readiness.

Security & best practices
-------------------------
- Never commit real API keys or tokens to source control. Use `.env` (excluded in `.dockerignore`) or the admin UI to store credentials in the OS keychain.
- The e621 integration requires a descriptive `User-Agent`. Set `E621_USER_AGENT` to a string that includes contact information.

Troubleshooting
---------------
- If keytar fails to install in Docker, ensure the base image has `libsecret-1-dev` (the provided `Dockerfile` installs it). For Alpine builds you may need different system packages.
- If hot-reload doesn't trigger inside containers on Windows, check volume mounts and that `nodemon` is running inside the container (the dev Dockerfile/run configuration does this).

Further work / roadmap
----------------------
- Finish session-based admin login (if needed) and secure the admin interface with proper auth.
- Add tests and CI for the API proxy and parser routes.
- Add rate-limiting/retry/backoff to the e621 proxy to better handle upstream limits.

License
-------
See repository root for license information.
