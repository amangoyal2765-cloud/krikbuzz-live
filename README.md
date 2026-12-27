# Krikbuzz Live

### Real-Time Cricket Match Centre with AI

Krikbuzz Live is a full-stack cricket platform providing live scores, ball-by-ball updates, fan discussions, match predictions and an AI-powered match assistant.

## Live Links

- Frontend: https://krikbuzz-live-rust-pi.vercel.app
- Backend: https://krikbuzz-live-g1ia.onrender.com
- GitHub: https://github.com/amangoyal2765-cloud/krikbuzz-live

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

Requirements: Node.js 22+, npm and a MongoDB connection.

Clone the repository:

```bash
git clone https://github.com/amangoyal2765-cloud/krikbuzz-live.git
cd krikbuzz-live
```

### Backend

```bash
cd backend
npm install
cp ../.env.example .env
```

Configure the environment variables in `backend/.env` with your own credentials.

Start the backend:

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

See `.env.example` for the required variable names:

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `FRONTEND_URL`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `BREVO_API_KEY`
- `SMTP_EMAIL`

Never commit actual credentials or secret values.

## API Endpoints

### Users

- POST `/api/users/register`
- POST `/api/users/login`
- POST `/api/users/forgot-password`
- POST `/api/users/verify-otp`
- POST `/api/users/reset-password`
- GET `/api/users/me`
- GET `/api/users/admin` (admin only)

### Matches

- GET `/api/matches`
- GET `/api/matches/:id/balls`
- POST `/api/matches/:id/ask`
- POST `/api/matches/demo` (admin only)

### Chat

- GET `/api/chat/:matchId`
- POST `/api/chat/:matchId`

### Predictions

- GET `/api/predictions/leaderboard`
- GET `/api/predictions/my`
- POST `/api/predictions/:matchId`

## AI Usage Log

### Runtime AI Integration

- **Groq API:** Used for AI-powered match assistance and cricket commentary.
- **Ask the Match:** Uses current match information stored in MongoDB to provide context-aware answers.
- **Local fallback:** When Groq is unavailable or its quota is exhausted, the assistant generates answers using match scores, wickets, overs, targets and recent deliveries.
- **AI commentary:** Depends on external API availability and quota limits.

### AI Development Assistance

AI assistance was used during development for:

- React component development and debugging.
- Backend API implementation and debugging.
- Architecture and code organization.
- Testing workflows and deployment troubleshooting.

AI-generated suggestions were reviewed, integrated and tested during development.

### Limitations

- Groq responses depend on API availability and quota.
- The local fallback handles common match-related questions but has limited generative capabilities.
- AI commentary may pause when API limits are reached.

## Feature Status

| Feature | Status |
|---|---|
| Live scoreboard | Implemented |
| Ball-by-ball updates | Implemented |
| Automatic demo startup and recovery | Implemented |
| Fan chat | Implemented |
| Ask the Match | Implemented with fallback |
| Predictions | Implemented |
| Leaderboard | Implemented |
| Email OTP | Implemented |
| AI commentary | Implemented; quota dependent |

## Test Accounts

No permanent test credentials are published in this repository.

Evaluators can:

1. Open the deployed application.
2. Select Sign Up and register using an accessible email address.
3. Complete email OTP verification.
4. Log in and access the match centre, predictions and fan chat.

Forgot-password functionality is available for registered accounts.

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for system architecture, data models, data flow and design trade-offs.
