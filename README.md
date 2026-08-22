# PrepPilot

PrepPilot is an AI-powered interview preparation tool. Paste a target job description and upload your resume (or describe yourself), and it generates a personalized interview report: a match score, tailored technical and behavioral questions with model answers, identified skill gaps, and a day-by-day preparation plan.

**Live Demo:** [prep-pilot-prep-ai.vercel.app](https://prep-pilot-prep-ai.vercel.app)

> Note: the backend runs on Render's free tier, which spins down after inactivity. The first
> request after a period of no traffic may take 30-60 seconds to respond while it wakes up -
> subsequent requests are fast.

## Features

- **AI-generated interview reports**: technical questions, behavioral questions, skill gap analysis, and a preparation roadmap, tailored to a specific job description and your resume/profile.
- **Resume parsing**: upload a PDF resume and PrepPilot extracts the text to personalize your report.
- **Tailored resume PDF export**: generate a job-tailored resume as a downloadable PDF, with contact links (GitHub, LinkedIn, portfolio, email) automatically turned into clickable links.
- **Full report PDF export**: download the entire interview report (questions, skill gaps, prep plan) as a PDF.
- **Practice Mode**: step through questions one at a time, reveal the model answer, mark a question reviewed, and self-rate your recall on a 5-star scale.
- **Regenerate a single section**: refresh just the technical questions, behavioral questions, skill gaps, or prep plan without regenerating the whole report.
- **Compare reports**: select 2–3 reports from your dashboard and view them side by side.
- **Shareable public links**: optionally make a report publicly viewable (read-only) via a share link, without requiring the viewer to log in.
- **Search, sort, and paginate** your saved reports from the dashboard.
- **Delete reports** you no longer need.
- **Accounts**: register/login, "remember me" (30-day session vs 1-day default), log out of all devices, change password, edit profile.
- **Dark/light theme toggle**, persisted across visits.
- **Toast notifications** for success/error feedback throughout the app.
- **Rate limiting** on auth and report-generation endpoints to blunt abuse. No usage caps or plans - report generation is free and unlimited.

## Tech Stack

**Frontend**
- React 19 + Vite 7
- React Router 7
- Axios
- Sass (CSS custom properties for theming)

**Backend**
- Node.js + Express 5
- MongoDB + Mongoose
- JWT authentication (httpOnly cookies), bcrypt password hashing
- Google Gemini (`@google/genai`) for report/resume generation
- Puppeteer for PDF generation
- `pdf-parse` for resume text extraction
- `express-rate-limit` for abuse prevention

## Project Structure

```
PrepPilot/
├── Backend/
│   ├── server.js                # entrypoint - connects to DB, starts the server
│   └── src/
│       ├── app.js               # Express app: middleware, routes, error handling
│       ├── config/
│       │   └── database.js      # MongoDB connection
│       ├── controllers/         # auth.controller.js, interview.controller.js
│       ├── middlewares/         # auth, rate limiting, file upload, error handling
│       ├── models/               # user, interviewReport, blacklist (logged-out tokens)
│       ├── routes/               # auth.routes.js, interview.routes.js
│       └── services/             # ai.service.js (Gemini + PDF generation)
│
└── Frontend/
    └── src/
        ├── app.routes.jsx        # route definitions
        ├── features/
        │   ├── auth/             # login, register, settings, etc.
        │   └── interview/        # dashboard, report view, practice mode, compare
        ├── shared/
        │   ├── toast/            # toast notification system
        │   └── theme/            # dark/light theme toggle
        └── lib/api.js            # shared axios instance
```

## Getting Started

### Prerequisites
- Node.js 18+
- A MongoDB database (local or hosted, e.g. MongoDB Atlas)
- A Google Gemini API key ([Google AI Studio](https://aistudio.google.com/))

### 1. Backend setup

```bash
cd Backend
npm install
cp .env.example .env   # then fill in the values below
npm run dev
```

The backend runs on `http://localhost:3000` by default.

**Backend environment variables** (`Backend/.env`):

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Port the server listens on (default `3000`) |
| `NODE_ENV` | No | `development` or `production` - affects cookie security settings |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random string used to sign auth tokens |
| `GOOGLE_GENAI_API_KEY` | Yes | Google Gemini API key |
| `CLIENT_URL` | Yes | Frontend origin, used for CORS (e.g. `http://localhost:5173`) |

### 2. Frontend setup

```bash
cd Frontend
npm install
cp .env.example .env   # optional - only needed if not pointing at localhost:3000
npm run dev
```

The frontend runs on `http://localhost:5173` by default.

**Frontend environment variables** (`Frontend/.env`):

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | No | Backend API base URL (default `http://localhost:3000`) |

### 3. Open the app

Visit `http://localhost:5173`, register an account, and generate your first interview report.

## Notes

- Resume uploads are limited to PDF files, 5MB max.
- Report generation is free with no usage cap - only IP-based rate limiting (see `Backend/src/middlewares/rateLimit.middleware.js`) protects against rapid-fire abuse of the AI API.
- There's no email verification or "forgot password" flow - if a user forgets their password, there's currently no self-service recovery path other than changing it while logged in.