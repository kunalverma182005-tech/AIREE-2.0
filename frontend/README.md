# AIREE 2.0 Frontend

Premium 3D Agentic AI Command Center built for the existing Python FastAPI AIREE 2.0 backend without modifying any backend files.

## Tech Stack

- **React 19 + Vite 6 + TypeScript**
- **Three.js + React Three Fiber + Drei** (Custom GLSL neural energy sphere, orbital gyroscope rings, floating particles, adaptive mid-range performance presets)
- **Framer Motion** (smooth page & panel transitions)
- **Tailwind CSS v4** (translucent glass panels, deep black / midnight blue design system)
- **Lucide React**
- **react-markdown + remark-gfm** (markdown-rendered agent responses)

## Running Locally

```powershell
cd frontend
npm install
npm run dev
```

By default, the frontend sends requests to `/api`, which Vite's dev server proxies to `http://127.0.0.1:8000` (so no CORS changes are needed in `backend/main.py`).

To point directly to another backend host or port, open **Settings** in the app and update **Backend Base URL**.

## Backend Endpoint Honesty

Only two backend endpoints currently exist in `backend/main.py`:

- `GET /status` — live health check and latency
- `POST /chat` — body `{"message": "user message"}`, returns `{"reply": "..."}`

Pages whose underlying backend read APIs are not yet implemented (`GET /agent/trace`, `GET /events`, `GET /reminders`, `GET /memory`, `GET /history`) are clearly marked as **Pending Integration** and do not display fabricated or mock data. They include one-click prompt launchers that interact with the real database via `POST /chat`.
