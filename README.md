# 🏏 Krikbuzz Live

**Real-Time Cricket Scoring and Fan Engagement Platform with AI-Powered Commentary**

Krikbuzz Live is a full-stack cricket application that provides live ball-by-ball score updates, real-time fan interaction, over predictions, leaderboards, and AI-powered cricket commentary.

## 🚀 Features

- **User Authentication:** Secure signup and login with JWT authentication and Fan/Admin roles.
- **Live Cricket Score:** Ball-by-ball score updates with runs, wickets, overs, and run rate.
- **Real-Time Updates:** WebSocket-based live delivery broadcasting.
- **Over Predictions:** Fans predict the total runs in an over and earn points.
- **Leaderboard:** Displays fan rankings based on prediction accuracy.
- **Live Chat:** Real-time fan communication with rate limiting and AI moderation.
- **AI Commentary:** Generates contextual cricket commentary from delivery data.
- **Ask Match AI:** Allows users to ask questions about match statistics.
- **Responsive UI:** Designed for desktop and mobile devices.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-Time Communication | WebSocket (`ws`) |
| AI Integration | Google Gemini API |
| API Testing | Postman |
| Version Control | Git, GitHub |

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
└── README.md
```

## ⚙️ Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Google Gemini API key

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

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=ws://localhost:5000
```

### 3. Install backend dependencies

```bash
cd ../server
npm install
```

Create `server/.env`:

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

Backend API: `http://localhost:5000`

Health check: `http://localhost:5000/api/health`

### 5. Start the frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend: `http://localhost:5173`

## 🔌 Main API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/matches` | Get matches |
| GET | `/api/matches/:id/balls` | Get match deliveries |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |
| GET | `/api/matches/:id/chat` | Get chat messages |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask Match AI |
| POST | `/api/matches/:id/simulate` | Simulate deliveries (Admin) |

## 🔄 Real-Time Communication

Krikbuzz Live uses WebSocket connections to broadcast:

- New ball deliveries.
- Live chat messages.
- AI-generated commentary.

WebSocket endpoint:

```text
/ws?matchId=<matchId>&since=<sequence>
```

## 🤖 AI Integration

Google Gemini API powers:

- AI-generated ball-by-ball commentary.
- Chat message moderation.
- Match-related question answering using stored match data.

## 🔐 Security

- Password hashing with bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Server-side prediction validation.
- Chat rate limiting.
- Environment variables for sensitive credentials.

## 👨‍💻 Developer

**Chethan Kumar B S**

- GitHub: https://github.com/chethankumarbs2004

## 📌 Project Status

Developed as a full-stack real-time cricket application featuring live scoring, fan engagement, and AI-powered functionality.