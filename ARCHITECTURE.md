# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live follows a client-server architecture.

The React frontend communicates with the Node.js backend through REST APIs for standard operations and WebSockets for real-time updates.

MongoDB stores application data, while Google Gemini provides AI-powered commentary, chat moderation, and match question answering.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[Fan / Admin] --> B[React Frontend]
    B --> C[Express REST API]
    B <--> D[WebSocket Server]
    C --> E[JWT Authentication]
    C --> F[MongoDB Atlas]
    C --> G[Google Gemini API]
    D --> F
    F --> H[Users]
    F --> I[Matches]
    F --> J[Deliveries]
    F --> K[Predictions]
    F --> L[Chat Messages]
    G --> M[AI Commentary]
    G --> N[Chat Moderation]
    G --> O[Ask Match AI]
```

## 3. Technology Layers

### Frontend
- React.js for component-based UI.
- Vite for development and production builds.
- CSS for responsive styling.
- Fetch API for backend communication.
- Native WebSocket client for live updates.

### Backend
- Node.js runtime.
- Express.js REST API.
- JWT authentication.
- bcryptjs password hashing.
- Mongoose for MongoDB interaction.
- Native WebSocket implementation using `ws`.

### Database
MongoDB Atlas stores:
- Users
- Matches
- Ball deliveries
- Predictions
- Chat messages

### AI Services
Google Gemini API supports:
- Ball-by-ball commentary generation.
- Chat content moderation.
- Match question answering.

## 4. Authentication Flow

1. User registers with name, email, and password.
2. Backend validates the registration details.
3. Password is hashed using bcryptjs.
4. User information is stored in MongoDB.
5. During login, credentials are verified.
6. Backend generates a JWT.
7. Frontend stores the authentication session.
8. Protected backend routes verify the JWT.
9. Admin-only routes additionally verify the user's role.

## 5. Live Match Data Flow

1. Admin submits a delivery through the simulation API.
2. Backend validates the request.
3. A unique sequence number is assigned to the delivery.
4. Delivery is stored in MongoDB.
5. Backend broadcasts the delivery through WebSockets.
6. Connected fans receive the update.
7. Frontend updates the score and match feed.
8. Gemini generates commentary asynchronously.
9. Generated commentary is stored and broadcast separately.

## 6. WebSocket Reconnection and Replay

Each delivery has an increasing sequence number.

When a client connects, it sends the latest sequence number it has received using the `since` parameter.

The server retrieves missed deliveries and sends them in sequence order.

This helps clients recover missed updates after reconnecting.

## 7. Prediction System

1. Authenticated fan selects an innings, over, and run bucket.
2. Backend checks whether the over has already started.
3. One prediction per fan per over is enforced.
4. Predictions are stored in MongoDB.
5. Once the over is completed, an authorized admin can settle predictions.
6. Points are calculated based on prediction accuracy.
7. Leaderboard displays total points and rankings.

## 8. Live Chat System

1. Authenticated user submits a message.
2. Backend applies rate limiting.
3. Gemini checks the message for abusive content.
4. Invalid content is rejected.
5. Approved messages