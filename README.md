# Krikbuzz Live

### Real-Time Cricket Match Centre with AI

Krikbuzz Live is a full-stack cricket platform providing live scores, ball-by-ball updates, fan discussions, match predictions and an AI-powered match assistant.

## Live Links

- Frontend: https://krikbuzz-live-rust-pi.vercel.app
- Backend: https://krikbuzz-live-g1ia.onrender.com

## Features

- Real-time cricket scoreboard and ball-by-ball feed.
- Automatic demo-match simulation and recovery.
- WebSocket-based live updates.
- Fan chat with authentication and rate limiting.
- AI match assistant using Groq with local fallback.
- AI-generated cricket commentary when available.
- Match predictions and automatic settlement.
- Leaderboard.
- JWT authentication and admin authorization.
- Forgot-password functionality with email OTP.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-time | WebSocket |
| AI | Groq API, local fallback |
| Email | Brevo API |
| Deployment | Vercel, Render |

## Project Structure

```text
krikbuzz-live/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── README.md
├── ARCHITECTURE.md
└── .env.example
```

## Local Installation

Requirements: Node.js 22+, npm and MongoDB connection.

Clone the repository:

```bash
git clone https://github.com/amangoyal2765-cloud/krikbuzz-live.git
cd krikbuzz-live
```

### Backend

```bash
cd backend
npm install
```

Create `backend/.env` using the variable names in the root `.env.example` file.

Start:

```bash
npm run dev
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Environment Variables

See `.env.example` for the required variable names. Never commit actual credentials.

## API Endpoints

### Users

- POST `/api/users/register`
- POST `/api/users/login`
- GET `/api/users/me`
- GET `/api/users/admin`
- POST `/api/users/forgot-password`
- POST `/api/users/verify-otp`
- POST `/api/users/reset-password`

### Matches

- GET `/api/matches`
- GET `/api/matches/:id/balls`
