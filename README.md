# EduGuide

EduGuide is a student career and education exploration platform. The project is a monorepo-style setup with a React + Vite frontend and a separate Node.js + Express REST API using MongoDB Atlas and Mongoose. It is not a Next.js or Firebase/Supabase application.

## Project layout

- `frontend/` — React, Vite, React Router, Axios, Recharts, Tailwind CSS and Lucide icons.
- `backend/` — Express API, Mongoose models, cookie-based JWT authentication, validation, rate limits and API integration.
- `backend/scripts/seed.js` — optional, idempotent seed of clearly unverified illustrative content.

## Requirements

- Node.js 20 or newer.
- MongoDB Atlas cluster and database user/network access configured.
- A strong random JWT secret (at least 32 characters).

## Local setup

Create a MongoDB Atlas database and user. In Atlas, allow connections only from the development environment or deployment service that needs access; do not use a publicly open network rule for production. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_URL=http://localhost:5173`. For a local preview only, the backend can also be started with a freshly generated temporary signing secret; this invalidates sessions if the API restarts. Keep all credentials private and out of version control.

From the repository root, install dependencies:

```sh
cd frontend && npm install
cd ../backend && npm install
```

Start the backend in one terminal:

```sh
cd backend
npm run dev
```

Start the frontend in another terminal:

```sh
cd frontend
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. API health is available at <http://localhost:4000/api/health>. The health endpoint reports whether the database connection is active.

## Sample content

If you want clearly unverified illustrative career, course and study-material records in a development database, run:

```sh
cd backend
npm run seed
```

The seed is optional and only inserts records if missing. It does not add fabricated college details, fees, rankings, placements or admission dates. Never treat illustrative content as verified institutional guidance.

## Environment variables

Backend (`backend/.env`):

- `PORT` — API port (defaults to `4000`).
- `NODE_ENV` — use `production` in deployment.
- `MONGODB_URI` — MongoDB Atlas connection string.
- `JWT_SECRET` — random secret with at least 32 characters.
- `FRONTEND_URL` — allowed frontend origin; comma-separated origins may be configured.
- `OPENAI_API_KEY` — optional, server-only key. The AI endpoint returns an explicit unavailable response if not configured.
- `OPENAI_MODEL` — optional model name (defaults to `gpt-4o-mini`).
- `ADMIN_SETUP_KEY` and `ADMIN_EMAIL` — optional protected admin promotion setup. Create the account for `ADMIN_EMAIL`, then call `POST /api/admin/initialize` with the setup key and matching email. Keep the setup key private and remove it after use.

Frontend (`frontend/.env`):

- `VITE_API_URL` — API base URL including `/api`; leave blank for the local Vite `/api` proxy, and set the deployed Render API URL in Vercel production.

The frontend never receives MongoDB, JWT or OpenAI credentials.

## API outline

- `GET /api/health`
- Authentication: `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me`.
- Catalog: `/api/careers`, `/api/courses`, `/api/colleges`, `/api/materials` (list/detail; admin write operations require an admin account).
- Student data: `/api/todos`, `/api/bookmarks`, `/api/quiz/questions`, `/api/quiz/submit`, `/api/quiz/results` (authenticated and user-scoped).
- Assistant: `POST /api/chat` (authenticated, rate-limited, server-side OpenAI call).
- Admin: `GET /api/admin/stats`; protected setup endpoint `POST /api/admin/initialize`.

Authentication cookies are HttpOnly. In production set the frontend origin exactly in `FRONTEND_URL` and serve both services over HTTPS. The admin setup endpoint must be used with a strong one-time key and disabled after initial setup.

## Deploy backend to Render

1. Push the project to a GitHub repository.
2. Create a Render Blueprint using `render.yaml` or create a Node web service with root directory `backend`, build command `npm install`, and start command `npm start`.
3. Set `MONGODB_URI`, `FRONTEND_URL` (the final Vercel URL), and `OPENAI_API_KEY` if the assistant should be enabled. Render generates `JWT_SECRET` from the blueprint.
4. In MongoDB Atlas, allow the Render service to connect using your production network policy.
5. Verify the deployed `/api/health` endpoint reports a connected database.

## Deploy frontend to Vercel

1. Import the GitHub repository into Vercel.
2. Set the project root directory to `frontend` and use the Vite defaults (`npm run build`, output `dist`). `frontend/vercel.json` provides client-side route fallback and baseline response headers.
3. Set `VITE_API_URL` to the deployed Render API URL plus `/api`, for example `https://your-api.onrender.com/api`.
4. Set the Render `FRONTEND_URL` to the exact deployed Vercel origin, then redeploy both services if configuration changed.
5. Test registration, login/logout, task create/update/delete, bookmarks, assessment submission and the AI unavailable state (or a configured assistant) on the deployed site.

## Current scope

The app provides a working dashboard, account forms, reflective career assessment, exploration views, roadmap checklist, personal planner, bookmarks and an assistant UI. Authentication, student-owned tasks, bookmarks and quiz results persist through the API when MongoDB and the backend are configured. Catalog records load from MongoDB, and the seed script is optional. Admission information and institution-specific data require verified content sources; this app does not claim that illustrative content is current or official. Password reset delivery requires an email provider and currently returns a clear unavailable response rather than reporting a false success. Admin content CRUD is exposed through protected API routes; an admin management UI is not yet included.
