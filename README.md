
# 🏏 Krikbuzz Live

### Real-Time Cricket Scoring and Fan Engagement Platform with AI-Powered Commentary

Krikbuzz Live is a full-stack cricket application designed to provide real-time match updates, interactive fan engagement, over predictions, leaderboards, and AI-powered features.

The platform allows fans to follow live cricket deliveries, participate in predictions, communicate through live chat, and interact with an AI match assistant.

## 🚀 Live Application

- **Frontend:** https://krikbuzz-live-opal.vercel.app
- **Backend API:** https://krikbuzz-live-jg3z.onrender.com
- **Health Check:** https://krikbuzz-live-jg3z.onrender.com/api/health
- **GitHub Repository:** https://github.com/chethankumarbs2004/krikbuzz-live

## ✨ Features

### 1. Authentication and Authorization
- User registration and login.
- JWT-based authentication.
- Password hashing using bcryptjs.
- Two roles: Fan and Admin.
- Server-side role-based access control.

### 2. Live Cricket Scoring
- Ball-by-ball delivery storage.
- Automatic delivery sequence numbering.
- Runs, wickets, extras, and legal ball tracking.
- Automatic over calculation.
- Live run rate calculation.

### 3. Real-Time WebSocket Updates
- Live delivery broadcasting.
- Real-time chat updates.
- AI commentary broadcasting.
- Sequence-based missed-delivery replay using the `since` parameter.

### 4. Over Predictions
- Fans predict the total runs scored in an upcoming over.
- Prediction buckets:
  - 0–5 runs
  - 6–10 runs
  - 11+ runs
- One prediction per fan per over.
- Predictions lock when the over begins.
- Admin can settle predictions after six legal deliveries.

### 5. Prediction Leaderboard
- Points based on prediction accuracy.
- Exact bucket prediction: 10 points.
- Adjacent bucket prediction: 3 points.
- Fan rankings based on accumulated points.

### 6. Live Fan Chat
- Real-time communication.
- Message history.
- Maximum five messages per user within ten seconds.
- AI-based message moderation.
- Abusive messages rejected with HTTP 422.

### 7. AI-Powered Features
- Ball-by-ball AI commentary.
- AI chat moderation.
- Ask Match AI for match-related questions.
- Match answers grounded in stored match statistics.

### 8. Responsive User Interface
- Desktop and mobile-friendly design.
- Live connection status.
- Match statistics.
- Loading, error, and empty states.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-Time | WebSocket (`ws`) |
| AI | Google Gemini API |
| API Testing | Postman |
| Version Control | Git, GitHub |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

## 🏗️ Project Architecture

```text
                  ┌─────────────────────┐
                  │     React Client    │
                  │    (Vite + CSS)     │
                  └──────────┬──────────┘
                             │
                  REST API + WebSocket
                             │
                  ┌──────────▼──────────┐
                  │   Node.js / Express │
                  │      Backend        │
                  └──────────┬──────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
   ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐
   │ Authentication│  │ Match APIs  │    │ Chat APIs   │
   │ JWT / bcrypt  │  │ Predictions │    │ Moderation  │
   └──────────────┘    └─────────────┘    └─────────────┘
                             │
                  ┌──────────▼──────────┐
                  │     MongoDB Atlas   │
                  │ Users, Matches,     │
                  │ Balls, Predictions, │
                  │ Chat Messages       │
                  └─────────────────────┘
                             │
                  ┌──────────▼──────────┐
                  │    Google Gemini    │
                  │ Commentary, Chat    │
                  │ Moderation, Q&A     │
                  └─────────────────────┘
```

## 📁 Project Structure

```text
krikbuzz-live/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── hooks/
│       ├── utils/
│       ├── App.jsx
│       ├── App.css
│       └── Auth.jsx
│
├── server/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── socket.js
│
├── .gitignore
├── README.md
└── ARCHITECTURE.md
```

## ⚙️ Local Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Google Gemini API key
- Git

### 1. Clone the repository

```bash
git clone https://github.com/chethankumarbs2004/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

Create a `client/.env` file:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=ws://localhost:5000
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd krikbuzz-live/server
npm install
```

Create a `server/.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Never commit environment files or expose API keys.

### 4. Start the backend

From the `server` directory:

```bash
npm run dev
```

Backend:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### 5. Start the frontend

Open another terminal:

```bash
cd krikbuzz-live/client
npm run dev
```

Frontend:

```text
http://localhost:5173
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id/balls` | Retrieve deliveries |
| GET | `/api/matches/:id/score` | Retrieve match score |
| POST | `/api/matches/:id/simulate` | Simulate delivery (Admin) |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| POST | `/api/matches/:id/predictions/settle` | Settle predictions (Admin) |
| GET | `/api/matches/:id/leaderboard` | Retrieve leaderboard |
| GET | `/api/matches/:id/chat` | Retrieve chat history |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask Match AI |

## 🔄 WebSocket Communication

WebSocket endpoint:

```text
/ws?matchId=<matchId>&since=<sequence>
```

The client connects to a match and receives real-time updates.

When reconnecting, the `since` parameter identifies the last received delivery sequence. The server replays subsequent stored deliveries in sequence order.

Supported event types:

- `ball`
- `chat`
- `commentary`

## 🤖 AI Integration

Google Gemini API is used for three main capabilities:

**AI Commentary:** Generates cricket commentary using delivery information.

**Chat Moderation:** Evaluates fan messages and rejects inappropriate content.

**Ask Match AI:** Answers questions using stored match information rather than inventing match statistics.

AI commentary runs asynchronously so delivery storage and broadcasting do not have to wait for commentary generation.

## 🔐 Security

- Password hashing with bcryptjs.
- JWT authentication.
- Protected API routes.
- Admin-only delivery simulation and prediction settlement.
- Server-side prediction validation.
- Chat rate limiting.
- AI-based message moderation.
- Environment variables for sensitive credentials.

## 🧪 Testing

The application has been tested for:

- User signup and login.
- Fan/Admin role restrictions.
- Live WebSocket delivery updates.
- Automatic score and over calculation.
- Illegal delivery handling.
- Prediction submission and duplicate prevention.
- Prediction settlement and leaderboard updates.
- Chat message submission and moderation.
- Chat rate limiting.
- AI commentary generation.
- Ask Match AI responses.
- Responsive UI behavior.
- Production deployment.

## 👨‍💻 Developer

**Chethan Kumar B S**

- GitHub: https://github.com/chethankumarbs2004

## 📌 Project Status

Krikbuzz Live is a deployed full-stack cricket application featuring real-time scoring, WebSocket communication, fan predictions, leaderboards, live chat, and AI-powered functionality.
