# Ledgerlens — AI Twin for Your Small Business

**Ledgerlens** is a mobile-first, installable PWA that acts as an AI twin for a small business (starting with a seeded Indian kirana/general store in `₹`, supporting English & Hinglish). Every feature connects through one shared data layer so scanning a shelf, recording a voice bill, debating a decision in the AI Boardroom, generating a WhatsApp poster, and tracking the live Business Health Score form one continuous story.

---

## Quick Start

### 1. Prerequisites
- **Node.js** v20+ (tested on v24.17.0) and **npm** v10+
- Optional: A **Google Gemini API Key** (`GEMINI_API_KEY`)
- Optional: **Firebase** project credentials (if omitted, Ledgerlens automatically runs in **Local Mock-Data Mode** with full CRUD and a **Reset demo data** button)

### 2. Install & Configure
```bash
npm install
cp .env.example .env
```
Edit `.env` and add your `GEMINI_API_KEY` (never commit `.env`).

> **Graceful Demo Fallback:** If `GEMINI_API_KEY` is not set, or if Gemini hits a quota/network limit, Ledgerlens never crashes—it displays a friendly notice and falls back to realistic cached sample responses. You can also toggle **Demo Mode: ON** in the top bar at any time.

### 3. Run Development Servers
```bash
npm run dev
```
- **Frontend (Vite + PWA):** `http://localhost:5173`
- **Backend (Express API):** `http://localhost:3001`

### 4. Run Tests & Production Build
```bash
npm test      # Unit tests for Health Score & Billing Fuzzy-Matcher
npm run build # TypeScript + Vite PWA production build across all workspaces
```

---

## Environment Variables (`.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Recommended | — | Google Gemini API key (kept server-side only) |
| `PORT` | No | `3001` | Backend Express port |
| `GEMINI_VISION_MODEL` | No | `gemini-2.5-flash` | Model for Shelf Scan |
| `GEMINI_AUDIO_MODEL` | No | `gemini-2.5-flash` | Model for Voice Billing |
| `GEMINI_REASONING_MODEL` | No | `gemini-2.5-flash` | Model for AI Boardroom |
| `GEMINI_BRIEFING_MODEL` | No | `gemini-2.5-flash` | Model for Morning Briefing |
| `GEMINI_IMAGE_MODEL` | No | `gemini-2.5-flash-image` | Nano Banana model for Poster Studio |
| `FIREBASE_PROJECT_ID` | No | — | Optional Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | No | — | Optional Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | No | — | Optional Firebase service account private key |
| `FIREBASE_STORAGE_BUCKET` | No | — | Optional Firebase Storage bucket |

All model names are centralized in [`server/src/config/models.config.ts`](server/src/config/models.config.ts) so you can swap any model in one place.

---

## Feature Status Table

| Feature | Zone | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Health Score & Morning Briefing** | `Home` | **Live** | Deterministic 0–100 gauge (4 sub-scores) + Gemini "Today's 3 Things", updates live |
| **Shelf Scan (Gemini Vision)** | `See` | **Live** | Photo upload/camera + sample shelf, editable **Estimated** counts, low-stock alerts |
| **Voice Billing (Gemini Audio)** | `Talk` | **Live** | Mic recording + Hinglish text input, fuzzy-matched bill, stock/dues update, WhatsApp/print bill |
| **AI Boardroom** | `Predict` | **Live** | 3-persona debate (Accountant, Marketer, Angry Customer) + **Estimate** Verdict -> Poster handoff |
| **Poster Studio (Nano Banana)** | `Grow` | **Live** | 2–3 poster variants, regenerate, festive/minimal/bold styles, English/Hinglish, Download & WhatsApp |
| **Inventory, Dues, Sales & Reviews** | `Control` | **Live** | 30 seeded products, 6 customers with udhaar, 18 sales, 15 reviews, WhatsApp reminders, Reset button |
| **Street Spy** | `Compete` | **Stretch / Preview** | Maps grounding competitor radar (UI preview card) |
| **Bargain Arena** | `Practise` | **Stretch / Preview** | Live voice haggling practice (UI preview card) |
| **Roadmap Suite** | `Compete / Practise` | **Roadmap** | Paper to Digital, AI Co-founder, Payment Chaser, Festival Radar, Jingle Maker, Content Machine, Review Doctor |

---

## 3-Minute Demo Script (Connected Story)

1. Click **Live Demo** in the top header (or start on **Home** to view the **Health Score** and **Today's 3 Things**).
2. **See (Shelf Scan):** Click **Try Sample Kirana Shelf** (or upload a shelf photo), review the estimated counts & low-stock alerts, and click **Confirm & Update Stock**. Watch the Health Score update live.
3. **Talk (Voice Billing):** Speak or click **Parse** on `"2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar"`. Review the fuzzy-matched ₹65 bill, click **Confirm & Save Bill**, and view the printable / WhatsApp-shareable bill.
4. **Predict (AI Boardroom):** Click **Debate** on `"Should I give 20% off this weekend?"`. Read the 3-persona debate and the **Estimate** Verdict card, then click **Create poster for this →**.
5. **Grow (Poster Studio):** The offer is pre-filled from the Boardroom. Choose style & language, click **Generate Posters**, and download or share on WhatsApp.

---

## Privacy Note

Shelf images and voice recordings are processed **in memory only** to extract structured counts or bill items. **Raw audio is never stored** on disk or in the database.
