# VitalSync — Frontend

React dashboard for the Intelligent Health Monitor.

## Stack
- React 18 + React Router 6
- Recharts (LineChart, BarChart, RadarChart)
- Firebase SDK (Auth, Firestore, Storage)
- WebSocket for live data
- CSS Variables + Google Fonts (Syne + Space Mono)

## Setup

```bash
npm install
npm start
```

Open http://localhost:3000

## Environment Variables

Copy `.env` and update for production:

```
REACT_APP_API_URL=http://localhost:8000
REACT_APP_WS_URL=ws://localhost:8000
```

## Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| alice@health.com | alice123 | user |
| admin@health.com | admin123 | admin |

## Pages

| Route | Description |
|-------|-------------|
| `/login` | Auth page with demo quick-fill |
| `/dashboard` | Live user grid + alert sidebar |
| `/users` | Patient table with live vitals |
| `/alerts` | Alert log with severity filters |
| `/analytics` | Multi-chart analytics + LSTM |
| `/export` | CSV/PDF export with preview |
| `/admin` | Audit logs, users, anomaly report (admin only) |

## Build for Production

```bash
npm run build
# Then deploy /build to Firebase Hosting:
firebase deploy --only hosting
```
