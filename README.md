# Smart Interview Preparation & Coding Platform (InterviewPrep.AI)

A production-level, full-stack technical interview preparation and coding practice platform inspired by LeetCode and modern AI-based screening platforms. 

The application is built using a **Java Spring Boot** backend following clean layered architecture guidelines and a **React.js** frontend styled with a modern, glassmorphic dark-theme 3D design.

---

## Technical Stack & Architectural Diagram

### Architecture Flow
```
[React SPA Client (Vite)] <--- (REST APIs / JWT) ---> [Spring Boot Controller]
       |                                                    |
   (STOMP WebSockets)                                  [Service Layer]
       |                                                    |
       v                                         +----------+----------+
[Live Leaderboard / Notifications]               |                     |
[Global Solves / Arena Chat]                     v                     v
                                         [JPA Repositories]   [Dynamic Sandbox Executor]
                                                 |                     |
                                                 v                     v
                                         [H2 / MySQL DB]     [Isolated Java Compilation]
```

### Core Technologies
*   **Backend**: Java 17, Spring Boot 3.2.5, Spring Security 6, JWT (jjwt), Hibernate/JPA, WebSockets (STOMP), Java Compiler Tooling.
*   **Frontend**: React.js, Vite, Monaco Editor, Recharts (Heatmap/Graphs), SockJS, StompJS, Lucide React, Vanilla CSS (3D tilt transitions).
*   **Database**: H2 (Dev profile, in-memory) / MySQL 8.0 (Prod profile, Docker persistent).
*   **Containers**: Docker, Docker Compose multi-container networks.

---

## Core Features & Real-Time Modules

### 1. JWT Authentication & Role-Based Authorization
*   Secure register and login mechanisms utilizing `BCryptPasswordEncoder`.
*   Role-based authorization limits challenge creation/modification (`ADMIN` role) while allowing standard solving actions (`USER` role).

### 2. Online Code Execution Sandbox (`JavaCodeExecutor`)
*   A secure process-isolated sandbox. User code is written to a temporary workspace alongside a test-case driver (`Main.java`), compiled using the system Java compiler (`javac`), and executed in a separate process.
*   Enforces a **3-second timeout limit** (to prevent infinite loops / Time Limit Exceeded) and captures standard output and runtime exceptions.
*   **Vitals Progress Bar**: In the coding workspace, code compilation is represented as streaming stages (e.g. spinning up JVM, compilation, linking, running assertions) coupled with a smooth neon progress bar.

### 3. AI Mock Interview Assistant
*   Users select technical topics (Java Core, OOP, DBMS, OS, Computer Networks) and start simulated mock sessions.
*   Integrates with **Google Gemini 1.5 Flash API** using native HTTP clients. If no API key is specified, the application falls back to a custom **semantic keyword-matching evaluator** so that mock sessions operate cleanly out of the box.

### 4. Real-Time WebSocket Infrastructure (STOMP over SockJS)
*   **Live Leaderboards**: Contest standings are recalculated on every successful submission and broadcasted in real time over `/topic/contests/{id}/leaderboard` to all active contest pages.
*   **Contest Arena Chat Rooms**: An integrated chat room next to the leaderboard. Employs `/app/chat/{contestId}` to broadcast live strategy/banter to `/topic/contests/{contestId}/chat` and caches the last 50 entries in memory.
*   **Active Session Tracker**: A WebSocket listener that monitors connections, disconnections, and subscriptions to accurately broadcast the active user count globally on `/topic/online-count`.
*   **Global Activity Solve Feed**: Subscribes to `/topic/activity` and displays user solved events instantly in the dashboard sidebar.
*   **Real-Time Alerts Bell**: Displays real-time toast alerts and shakes the navbar Bell icon dynamically via keyframe animations when a new notification arrives.

### 5. Spaced Repetition System (SRS Revision)
*   Applying learning curves, the platform automatically logs a revision reminder when you solve a problem.
*   Reminders are re-scheduled at expanding intervals (1 day, 3 days, 7 days, 14 days, 30 days) each time they are marked complete to optimize memory retention.

### 6. Analytical Performance Dashboard
*   Displays progress indicators including solves, accuracy, and an **Interview Readiness Index** out of 100.
*   Calculates **AI-based Weak DSA Topics** by analyzing categories with low solve ratios and automatically lists practice recommendations.
*   Renders a calendar heatmap showing submission frequencies in the last 150 days.

### 7. Interactive 3D Aesthetics
*   **Floating Neon Background Orbs**: Slow-animating orbs (indigo and purple) float in the background, adding ambient SaaS glassmorphism depth.
*   **Digital Grid Backdrop**: A background mesh grid generated via CSS linear-gradients to simulate a 3D editor/development coordinate space.
*   **Interactive 3D Tilt Cards**: Key panels (stats metrics, login boxes, contest maps) track cursor coordinates and rotate dynamically on the X and Y axes relative to the cursor position.
*   **Tactile 3D Buttons**: Active click feedback transitions depress buttons on press.

---

## API Endpoints Reference

### Authentication (`/api/auth`)
*   `POST /api/auth/register`: Create a new user account.
*   `POST /api/auth/login`: Authenticate credentials and retrieve JWT.
*   `GET /api/auth/profile`: Fetch the current profile details.

### Challenges (`/api/problems`)
*   `GET /api/problems`: Get paginated coding challenges (supports filters: `category`, `difficulty`, `company`, `search`).
*   `GET /api/problems/{id}`: Load a single problem spec.
*   `POST /api/problems`: Publish a new challenge (*Admin Only*).
*   `PUT /api/problems/{id}`: Modify a challenge (*Admin Only*).
*   `DELETE /api/problems/{id}`: Remove a challenge (*Admin Only*).

### Submissions (`/api/submissions`)
*   `POST /api/submissions`: Submit code solution for sandbox verification.
*   `GET /api/submissions`: Retrieve user submission logs.
*   `GET /api/submissions/problem/{problemId}`: Retrieve solve history for a specific challenge.

### Mock Interviews (`/api/interview`)
*   `GET /api/interview/question`: Fetch a random interview question (filter by `category`).
*   `POST /api/interview/answer`: Grade answer response and return AI reviews.
*   `GET /api/interview/history`: View past interview attempt scores.

### Contests & Chat (`/api/contests`)
*   `GET /api/contests`: List active, upcoming, and ended contests.
*   `GET /api/contests/{id}`: Fetch contest detail and problem listings.
*   `POST /api/contests`: Schedule a new contest (*Admin Only*).
*   `POST /api/contests/{id}/register`: Join a contest.
*   `GET /api/contests/{id}/leaderboard`: Load the ranking table.
*   `GET /api/contests/{id}/chat/history`: Retrieve recent chat history logs.

### Analytics & Spaced Revision (`/api/analytics`, `/api/revision`, `/api/notifications`)
*   `GET /api/analytics`: Fetch metrics, heatmap, weak topics, and readiness scores.
*   `GET /api/analytics/leaderboard`: Fetch global user standings.
*   `GET /api/revision`: List pending spaced repetition tasks.
*   `POST /api/revision/{id}/complete`: Resolve a revision.
*   `GET /api/notifications`: Retrieve user alerts.

---

## Setup & Running Instructions

### Local Development (Default `dev` profile with H2 database)

#### Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Build the project and run unit tests:
    ```bash
    mvn clean test
    ```
3.  Launch the Spring Boot backend:
    ```bash
    mvn spring-boot:run
    ```
    *The server will start on `http://localhost:8080`.*
    *Swagger documentation will be available at `http://localhost:8080/swagger-ui/index.html`.*

#### Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run the development server:
    ```bash
    npm run dev
    ```
    *The web application will open on `http://localhost:5173`.*

---

### Docker Deployment (Default `prod` profile with MySQL database)

Deploy the database, backend, and frontend as a unified service stack:

1.  Make sure Docker and Docker Compose are installed.
2.  Configure your Gemini API key inside `docker-compose.yml` if you want dynamic AI grading (optional, falls back to mock grading if omitted):
    ```yaml
    environment:
      - GEMINI_API_KEY=your_actual_key_here
    ```
3.  Build and boot the container network from the workspace root directory:
    ```bash
    docker-compose up --build
    ```
4.  Access the applications:
    *   **Web Client UI**: `http://localhost:5173`
    *   **REST API Swagger**: `http://localhost:8080/swagger-ui/index.html`
    *   **Database (MySQL)**: `localhost:3306` (username: `root`, password: `password`)

#### Pre-seeded Credentials
*   **Platform User**: `user@example.com` / `password`
*   **Platform Administrator**: `admin@example.com` / `password`
