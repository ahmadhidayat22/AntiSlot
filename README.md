# 🛡️ AntiSlot - AI Comment Moderator

<div align="center">

![AntiSlot Banner](https://img.shields.io/badge/AntiSlot-AI%20Spam%20Detection-00D4FF?style=for-the-badge&logo=youtube&logoColor=white)

**Automatically detect and remove spam comments from your YouTube videos using AI-powered analysis.**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)

</div>

---

## ✨ Features

- 🤖 **AI-Powered Spam Detection** - Keyword analysis with confidence scoring
- 📺 **YouTube Integration** - OAuth2 connection to scan your channel's videos
- 🚀 **Auto-Pilot Mode** - Automatically delete high-confidence spam comments
- 📊 **Analytics Dashboard** - Real-time statistics and detection timeline
- 🔒 **Secure Authentication** - JWT-based auth with password hashing
- 🎨 **Modern UI** - Cyberpunk-themed dark mode with glassmorphism effects

---

## 🖥️ Tech Stack

### Frontend
- **React 18** + TypeScript
- **Vite** - Fast build tool
- **Tailwind CSS** + shadcn/ui
- **Framer Motion** - Animations
- **React Router** - Navigation
- **TanStack Query** - Data fetching

### Backend
- **Node.js** + Express.js
- **Sequelize ORM** + MySQL
- **JWT** - Authentication
- **googleapis** - YouTube Data API v3

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8+
- Google Cloud Project with YouTube Data API v3 enabled

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/AntiSlot.git
cd AntiSlot

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend && npm install
```

### 2. Configure Environment

```bash
# Backend (.env)
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=antislot_db

# JWT
JWT_SECRET=your-super-secret-key

# Google OAuth (YouTube API)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/youtube/callback

# Frontend URL
FRONTEND_URL=http://localhost:8086
```

### 3. Setup Database

```sql
CREATE DATABASE antislot_db;
```

### 4. Run Application

```bash
# Terminal 1: Backend (port 5000)
cd backend && npm run dev

# Terminal 2: Frontend (port 8086)
npm run dev
```

### 5. Open Browser

Visit `http://localhost:8086`

---

## 📁 Project Structure

```
AntiSlot/
├── src/                    # Frontend (React)
│   ├── components/         # UI components
│   ├── pages/              # Route pages
│   └── lib/                # Utilities & API client
├── backend/                # Backend (Node.js)
│   ├── src/
│   │   ├── config/         # Database config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, error handling
│   │   ├── models/         # Sequelize models
│   │   ├── routes/         # API routes
│   │   └── services/       # Business logic
│   └── .env                # Environment variables
└── README.md
```

---

## 🔗 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | User registration |
| `/api/auth/login` | POST | User login |
| `/api/auth/me` | GET | Get current user |
| `/api/stats` | GET | Dashboard statistics |
| `/api/detections` | GET | List spam detections |
| `/api/youtube/auth` | GET | Start YouTube OAuth |
| `/api/youtube/videos` | GET | List channel videos |
| `/api/youtube/scan/:videoId` | POST | Scan video for spam |

---
### ! Important !
## 🔧 Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable **YouTube Data API v3**
4. Create **OAuth 2.0 credentials** (Web application)
5. Add authorized redirect URI: `http://localhost:5000/api/youtube/callback`
6. Copy Client ID and Secret to `.env`

---

## 📸 Screenshots

| Dashboard | YouTube Videos |
|-----------|----------------|
| Real-time stats & recent detections | Video grid with scan functionality |

---

## 📝 License

This project is licensed under the MIT License.

---

<div align="center">

**Built with ❤️ for content creators**

</div>
