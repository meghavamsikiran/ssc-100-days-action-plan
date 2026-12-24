# Spring Boot + React Migration

The original static site at the repo root (`index.html`, `styles.css`, `app.js`, `google-apps-script.gs`) is kept untouched so your live Vercel deployment (`https://sscmarksentry.vercel.app`) continues working without any interruption.

## Folder Structure

- `backend/` — **Java Spring Boot 3.5** API proxy backed by your existing **free live Google Sheets Apps Script** endpoint (no paid database or local-only storage needed).
  - `GET /api/health` — Health check
  - `GET /api/store` — Pull live store from Google Sheets
  - `POST /api/store` — Validate and push store to Google Sheets
- `frontend/` — **React 18 + Vite** frontend preserving 100% of existing features, IDs, CSS, ExcelJS formulas, and single-tap custom calendar popup.

## Running Locally

### 1. Backend (Spring Boot)
Note: Your machine has **Java 25** installed (`jdk-25.0.4.1`), not Java 28 (Java 28 is not installed/released here). `backend/pom.xml` is configured for Java 25. Install Maven (`brew install maven`) if not already installed, then run:
```bash
cd backend
mvn spring-boot:run
```
Runs at `http://localhost:8080`.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173` (and proxies `/api` to `http://localhost:8080`).

## Free Hosting Note
Since you don't want paid backend servers or local-only data, both the static root site AND `frontend/` continue using your live **Google Sheets Apps Script** backend for free persistent cloud storage with zero data loss.

