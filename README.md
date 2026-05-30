# Aura | Premium Blogging & Collaborative Sanctuary ✨

Aura is a state-of-the-art, breathtaking blogging platform featuring secure user registration, relational database integration, complete article CRUD management, and a fluid, real-time nested conversational hub.

This application is built as a highly responsive, glassmorphic **Single-Page Application (SPA)** that runs entirely locally with zero external service dependencies. It uses a modern **Node.js/Express** REST API backend coupled with an integrated, zero-configuration **SQLite** database engine.

---

## 🎨 Visual Design Aesthetics

*   **Custom Vanilla CSS Design System**: Uses curated HSL-tailored variables to render a beautiful dark mode by default, which transitions seamlessly into a crisp, warm light mode at the tap of a button.
*   **Tactile Glassmorphism**: Cards, headers, and notification popups utilize sophisticated multi-layered backdrop filters (`backdrop-filter: blur(16px)`), sub-pixel border frostings, and complex ambient drop shadows.
*   **Vibrant Pastel Avatars**: Registers users with one of ten pre-configured vibrant HSL linear gradient background colors, ensuring every conversational thread looks visually outstanding.
*   **Interactive Micro-Animations**: Smooth sliding entries, shake effects for invalid input forms, keyframe card lift-ups, pulse-pulsating orbital background blobs, and slide-in toast notifications.

---

## ⚡ Technical Highlights

1.  **Zero-Overhead Database Integration**: Leverages a local **SQLite** database file (`database.sqlite`). Launches instantly without docker setups or network ports maps, implementing fully relational schemas.
2.  **Stateless Security**: Integrates secure **JWT (JSON Web Tokens)** stored in the browser's `localStorage` to authorize protected REST API endpoints.
3.  **Encrypted Credentials**: Users' passwords are securely encrypted using **bcryptjs** on registration.
4.  **Lightweight SPA Hash Router**: Custom router parses URL paths (`#/`, `#/post/:id`, `#/create`, `#/edit/:id`) programmatically, loading views instantly without annoying full page reloads.
5.  **Offline-Capable Custom Markdown Parser**: Translates classic markdown tags (headings, blockquotes, bold/italic, code blocks, and list hierarchies) into rich semantic HTML structures on the fly.
6.  **Interactive Dialogue Alerts**: Eliminates browser dialogs in favor of a sleek, native toast notification engine dispatching beautiful informative alerts.

---

## 📁 System Architecture

```
Blog Platform with Comments/
├── database.sqlite            # Relational SQL database file (Generated on start)
├── package.json               # Scripts, engines, and NPM dependencies
├── database.js                # SQLite relational tables schemas and initial seeds
├── server.js                  # Express bootstrap, static directory serving, and REST endpoints
├── middleware/
│   └── auth.js                # JWT parsing and auth guard middleware
└── public/                    # Frontend client-side resources
    ├── index.html             # HTML5 single-page application skeletal shell
    ├── css/
    │   └── style.css          # Core custom styles, theme variables, and keyframe animations
    └── js/
        ├── api.js             # Fetch API service wrapper class
        ├── router.js          # SPA route manager and URL query parser
        └── app.js             # Frontend controller, state engine, and layout renderers
```

---

## 🛠️ Quickstart Installation

Ensure you have [Node.js](https://nodejs.org/) installed (v16.0.0 or higher).

### 1. Install Dependencies
In your terminal, navigate to this workspace folder and run:
```bash
npm install
```

### 2. Launch Server
Start the local server by running:
```bash
npm start
```

You will see the startup banner displaying local access information:
```
====================================================
  🚀 PREMIUM BLOG PLATFORM SERVER RUNNING          
  🔗 Local Access: http://localhost:3000        
  📂 Static Directory: /public                     
====================================================
```

### 3. Explore
Open your web browser and navigate to:
**[http://localhost:3000](http://localhost:3000)**

---

## 👤 Preloaded Seed Accounts
The database automatically seeds itself with three beautiful initial users so the dashboard looks vibrant and alive on your very first visit. You can log into any of these accounts using the default password:

*   **User 1**:
    *   Username: `ElaraVance`
    *   Password: `password123`
*   **User 2**:
    *   Username: `MarcusDev`
    *   Password: `password123`
*   **User 3**:
    *   Username: `SophiaAesthetics`
    *   Password: `password123`

---

## 📡 RESTful API Documentation

### Auth Operations
*   `POST /api/auth/register` - Creates a new user profile.
*   `POST /api/auth/login` - Authenticates user username/email and returns a JWT token.
*   `GET /api/auth/me` - Verifies token validity and returns active profile details.

### Article operations
*   `GET /api/posts` - Lists all stories, supporting filters (`?category=Design`) and search queries (`?search=glass`).
*   `GET /api/posts/:id` - Fetches single article details.
*   `POST /api/posts` - Publishes a new story (Requires JWT).
*   `PUT /api/posts/:id` - Modifies an existing draft (Requires JWT, Author ownership).
*   `DELETE /api/posts/:id` - Permanently deletes an article and its comment history (Requires JWT, Author ownership).

### Comments operations
*   `GET /api/posts/:id/comments` - Fetches a chronologically-sorted list of comments for a story.
*   `POST /api/posts/:id/comments` - Posts a new conversational bubble (Requires JWT).
*   `DELETE /api/comments/:id` - Deletes a comment (Requires JWT; Commenter or Article Author ownership).
