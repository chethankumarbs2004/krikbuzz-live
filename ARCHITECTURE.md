# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live follows a client-server architecture.

The React frontend communicates with the Node.js and Express backend using REST APIs for standard operations and WebSockets for real-time communication.

MongoDB Atlas stores application data, while Google Gemini provides AI-powered commentary, chat moderation, and match question answering.

The application supports two user roles: Fan and Admin.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[Fan / Admin] --> B[React Frontend]
    B -->|REST API| C[Express Backend]
    B <-->|WebSocket| D[WebSocket Server]

    C --> E[JWT Authentication]
    C --> F[Business Logic]
    F --> G[MongoDB Atlas]

    D --> G

    G --> H[Users]
    G --> I[Matches]
    G --> J[Ball Deliveries]
    G --> K[Predictions]
    G --> L[Chat Messages]

    F --> M[Google Gemini API]
    M --> N[AI Commentary]
    M --> O[Chat Moderation]
    M --> P[Ask Match AI]
```

## 3. Technology Layers

### Frontend
- React.js for component-based UI.
- Vite for development and production builds.
- CSS for responsive styling.
- Fetch API for REST communication.
- Native WebSocket client for real-time updates.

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
- Chat message moderation.
- Match-related question answering.

## 4. Authentication and Authorization Flow

1. User registers with name, email, and password.
2. Backend validates registration details.
3. Password is hashed using bcryptjs.
4. User information is stored in MongoDB.
5. During login, credentials are verified.
6. Backend generates a JWT.
7. Frontend stores the authentication session.
8. Protected backend routes verify the JWT.
9. Admin-only routes additionally verify the user's role.

Public registration creates Fan accounts. Admin permissions are enforced by backend middleware rather than relying only on frontend visibility.

## 5. Live Match Data Flow

1. Admin submits a delivery through the simulation API.
2. Backend validates the request and match status.
3. Backend calculates the delivery's over and ball number using the legal delivery count.
4. A unique sequence