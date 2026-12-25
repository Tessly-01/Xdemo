# Xdemo

A full-stack X (Twitter) clone built with a modular Node.js, Express, and MongoDB backend and a lightweight HTML/CSS/JavaScript frontend.

## Features

- **Posts & Feeds:** Create posts and browse the timeline
- **Interactions:** Like, repost, bookmark (with a dedicated Bookmarks tab), and reply to posts
- **Navigation & Discovery:** User profiles and search
- **Persistent Storage:** Powered by MongoDB (Atlas/Mongoose) with a seed script for sample data

## Project Structure

```text
Xdemo/
├── backend/
│   ├── controllers/     # Request handlers
│   ├── models/          # Mongoose schemas/models
│   ├── routes/          # Express API routes
│   ├── .env.example     # Environment variable template
│   ├── package.json     # Dependencies and npm scripts
│   ├── seed.js          # Sample database seed script
│   └── server.js        # Express server entry point
└── frontend/
    ├── index.html       # Main UI
    ├── style.css        # Styling
    └── app.js           # Client-side logic & API calls
