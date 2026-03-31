# Frontend

## Overview

Modern React SPA for the Blog Platform. Users can browse posts, register/login, create blog posts, comment, and like.

## Tech Stack

| Component        | Choice               |
|------------------|----------------------|
| Framework        | React 18             |
| Routing          | React Router 6       |
| Build Tool       | Vite 5               |
| Styling          | Vanilla CSS (custom) |
| HTTP Server      | Nginx (production)   |

## Features

- 🏠 **Home page** — Post feed with search, category filter, pagination
- 📝 **Post detail** — Full post content, comments, likes
- ✍️ **Create/Edit post** — Rich editor with categories, tags
- 🔐 **Auth** — Login/Register with JWT
- 👤 **Profile** — View/edit profile, see user's posts
- 🌙 **Dark theme** — Modern glassmorphism design
- 📱 **Responsive** — Mobile-friendly layout

## Getting Started

```bash
# From project root
docker compose up frontend --build

# Or run locally
cd frontend/
npm install && npm run dev
```

Access at: `http://localhost:3000`

## Project Structure

```
frontend/
├── Dockerfile           # Multi-stage build (Vite → Nginx)
├── nginx.conf           # Nginx config with API proxy
├── package.json
├── vite.config.js
├── index.html
└── src/
    ├── main.jsx         # React entry point
    ├── App.jsx          # Router + Auth context + Navbar
    ├── api.js           # API client module
    ├── index.css        # Global styles (dark theme)
    └── pages/
        ├── Home.jsx         # Post feed
        ├── PostDetail.jsx   # Single post view
        ├── CreatePost.jsx   # New post editor
        ├── EditPost.jsx     # Edit post editor
        ├── Login.jsx        # Login form
        ├── Register.jsx     # Registration form
        └── Profile.jsx      # User profile
```

## Notes

- All API calls go through the **API Gateway** via Nginx reverse proxy (`/api/*`)
- JWT token stored in `localStorage`
- SPA routing handled by Nginx `try_files` directive