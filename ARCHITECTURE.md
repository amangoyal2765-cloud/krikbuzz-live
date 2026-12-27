# Krikbuzz Live — System Architecture

## 1. Overview

Krikbuzz Live uses a client-server architecture. The React frontend communicates with the Express backend through REST APIs and WebSockets. MongoDB Atlas stores persistent application data.

## 2. Architecture Diagram

```mermaid
flowchart TD
    U[User Browser]
    F[React Frontend]
    A[Express REST API]
    W[WebSocket Server]
    DB[(MongoDB Atlas)]
    S[Match Simulator]
    P[Prediction Settlement]
    AI[AI Match Assistant]
    G[Groq API]
    E[Brevo Email API]

    U --> F
    F -->|HTTP Requests| A
    F <-->|Live Updates| W
    A <--> DB
    W <--> DB
    S --> DB
    S --> W
    DB --> P
    A --> AI
    AI --> G
    AI -->|Local Fallback| DB
    A --> E
```

## 3. Frontend

Built using React 19, Vite and Tailwind CSS.

### Main Pages

- Dashboard
- Match Centre
- Login and Signup
- Forgot Password
- OTP Verification
- Password Reset

### Main Components

- Scoreboard
- Ball Feed
- Chat
- Ask the Match
- Prediction
- Leaderboard
- Navbar

Axios handles HTTP requests and React Router handles navigation.

## 4. Backend

Built using Node.js and Express.

### Controllers

- **User Controller:** Registration, login and password recovery.
- **Match Controller:** Match retrieval, ball history, AI questions and demo creation.
- **Chat Controller:** Retrieving and sending chat messages.
- **Prediction Controller:** Predictions and leaderboard.

### Services

- **Match Simulator:** Generates cricket deliveries and updates match progress.
- **AI Commentary:** Generates commentary through Groq when available.
- **Prediction Settlement:** Processes and settles predictions.

### Middleware

- JWT authentication.
- Admin authorization.

## 5. Database Design

### User

Stores user identity, password hash, role and authentication information.

### Match

Stores teams, status, innings, score, wickets, legal balls, target and result.

### Ball

Stores delivery sequence, innings, runs, wickets and commentary.

### Chat

Stores match-linked messages and user information.

### Prediction

Stores user predictions, match association and settlement information.

## 6. Match Simulation Data Flow

1. Backend checks for an existing live demo match during startup.
2. Existing live demo matches are resumed.
3. If no live demo exists, a new demo match is created.
4. Simulator generates deliveries and updates MongoDB.
5. WebSocket broadcasts match updates.
6. Prediction settlement processes completed overs.
7. Match completion triggers the configured next-demo-match creation flow.

## 7. AI Assistant Data Flow

1. User submits a question through Ask the Match.
2. Backend retrieves match information and recent deliveries from MongoDB.
3. Groq generates an answer when available.
4. If Groq is unavailable or rate-limited, the local match-data fallback responds.
5. Backend returns the answer to the frontend.

## 8. Chat Data Flow

1. Authenticated user submits a message.
2. Backend validates the message and match ID.
3. Rate limiting and local content filtering are applied.
4. Message is stored in MongoDB.
5. WebSocket broadcasts the message to connected clients.

## 9. Authentication

JWT authentication protects private endpoints. Admin middleware restricts administrative operations. Password recovery uses email OTP verification.

## 10. Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **AI:** Groq
- **Email:** Brevo

## 11. Design Trade-offs

### WebSockets

Chosen for low-latency delivery updates instead of repeatedly polling for every ball.

### MongoDB

Chosen for flexible match, ball, user, chat and prediction documents.

### AI Fallback

Local match-data responses preserve basic assistant functionality when the external Groq API is unavailable. The fallback has less conversational capability than an LLM.

### Rate Limiting

Chat requests are limited to reduce spam and unnecessary database operations.

### Separate Frontend and Backend Deployment

Allows independent deployment and scaling of the client and API.
