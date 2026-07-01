#  WanderTales — Collaborative Travel Journaling Platform

WanderTales is a modern full-stack web application designed for travelers to write, organize, and share their journeys. It features collaborative travel folders, structured journal pages with local image uploads, interactive commenting, storyteller social profiling, and an offline-first PIN-based security recovery system.

** Live Demo:** [wander-six.vercel.app](https://wander-six.vercel.app/)

---

##  Key Features

*   ** Collaborative Travel Folders:** Create folders to group your trips and invite travel partners using a built-in username-based permission system.
*   ** Zero-Latency Local Uploads:** Upload cover images for your journals directly from your PC. Images are encoded as Base64 strings on the client-side for immediate render previews and stored directly in MongoDB.
*   ** Indented Comment Threads & Moderation:** Engage with other travelers via structured nested replies. Features comment moderation that lets both comment authors and journal owners delete comments.
*   ** Storyteller Profiles & Follow Network:** Follow other travelers, view their public shared folders, search their catalog of experiences, and navigate directly to commenter profiles.
*   ** 4-Digit Security PIN Recovery:** Offline-first password reset flow. Reset forgotten passwords instantly using a 4-digit security PIN hashed securely with `bcryptjs`.
*   ** Modern Responsive Design:** Sleek terracotta theme built with CSS Variables, modern micro-interactions, custom modal overlays, and full responsiveness across desktop and mobile.

---

## The Tech Stack

### Frontend (Client)
*   **React.js** (Component-driven UI library)
*   **Vite** (Next-generation build tool & packager)
*   **React Router DOM** (Client-side routing and protected route layers)
*   **HTML5 FileReader API** (Direct client-side local file parsing)
*   **Vanilla CSS3** (Custom design tokens, Flexbox, Grid, transitions)

### Backend (Server)
*   **Node.js & Express.js** (Server runtime & API routing framework)
*   **Mongoose** (MongoDB Object Document Modeling for database validation & relations)
*   **JSON Web Tokens (JWT)** (Stateless, secure token-based user authorization)
*   **Bcrypt.js** (Security hashing for user passwords and recovery PINs)

### Database & Deployment
*   **MongoDB Atlas** (Cloud-hosted NoSQL database cluster)
*   **Vercel** (Frontend hosting with API rewrites proxy configuration)
*   **Render** (Backend web service deployment environment)

---

Wander/
├── client/                 # React Frontend (Vite)
│   ├── src/
│   │   ├── components/     # Layout headers, sidebars, modals
│   │   ├── context/        # Auth global state management
│   │   ├── pages/          # Feed, Profiles, Auth screens, Folder views
│   │   └── services/       # Client-side API fetch utilities
│   ├── vercel.json         # Vercel rewrite configuration
│   └── vite.config.js      # Dev server configurations & API proxy rules
│
└── server/                 # Express Backend
    ├── config/             # Database connection setups
    ├── controllers/        # Auth, Folder, Journal, Comment logic
    ├── models/             # Database Schemas (User, Folder, Journal, Comment)
    ├── routes/             # REST API endpoint registration
    └── server.js           # Server application initialization entry point
