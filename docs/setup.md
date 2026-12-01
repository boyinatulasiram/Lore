# LORE Setup Guide

## Prerequisites
- **Node.js** 20+ (tested with v22.14.0)
- **PostgreSQL** 15+ (local installation or Docker via `docker compose up -d`)

## 1. Environment Variables
Copy `.env.example` to `.env` in the repository root and configure:
```bash
cp .env.example .env
```
Key variables:
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Long random string (min 16 chars)
- `ADMIN_USERNAME` & `ADMIN_PASSWORD`: Initial administrator credentials
- `GEMINI_API_KEY` (optional for local dev without AI generation; required for Gemini content generation)
- `GROQ_API_KEY` (optional fallback AI provider)

## 2. Database Setup
Start PostgreSQL (if using Docker):
```bash
docker compose up -d
```
Run Prisma migrations and seed initial editions:
```bash
cd server
npx prisma migrate deploy
npm run prisma:seed
```

## 3. Running Locally
Backend API (port 4000):
```bash
cd server
npm run dev
```
Frontend (port 5173):
```bash
cd client
npm run dev
```

## 4. Running Tests
```bash
cd server
npm test
```
