# SafeHer Guard — Women Safety & Emergency Response Network

A full-stack, mobile-first Women Safety and Emergency Response web application built with a responsive frontend, SQLite database persistence, GPS geolocation, real-time trip monitoring, Web Audio emergency siren synthesis, Web Speech voice recognition, and incident reporting.

---

## 🌟 Key Features & Capabilities

### 1. 🆘 SOS Emergency Broadcast System
- **Giant Prominent SOS Button**: Mobile-optimized, pulsating button with tactile visual feedback.
- **5-Second Countdown Safeguard**: Visual countdown ring and beep timer allowing cancellation before distress alert dispatch.
- **Live GPS Beacon Acquisition**: Captures high-accuracy device GPS coordinates (`latitude`, `longitude`, `accuracy`).
- **Guardian Dispatch**: Auto-identifies all registered emergency contacts and logs distress events.
- **Multi-Channel Emergency Actions**:
  - Direct 1-tap phone calls to primary guardians and Police (911 / 112).
  - Pre-formatted SMS distress links with live Google Maps coordinates.
  - 1-tap WhatsApp distress beacon with timestamped emergency message.
- **Loud Emergency Siren**: Web Audio API oscillator synthesis generating dual-tone 650Hz–970Hz wail sirens.
- **Strobe Warning Light**: High-frequency screen strobe for nighttime deterrence.
- **Stop SOS**: Secured cancellation workflow that updates contacts on safe status.

### 2. 🚶 Safe Journey / Live Trip Sharing
- **Destination & Duration Presets**: Quick shortcuts (Home, College, Office, Metro) or custom destinations with 15m/30m/45m/60m timer presets.
- **Live Route & GPS Breadcrumbs**: Periodic location updates stored in database sessions.
- **Active Countdown HUD**: Circular time indicator with remaining minutes/seconds.
- **Delay Extension**: 1-click `+5m` and `+15m` delay buttons.
- **Overdue Journey Protection**: Automated safety check modal when expected journey time expires, alerting emergency contacts if unacknowledged.
- **Safe Arrival Confirmation**: Ends live session and archives trip details to database history.

### 3. 🗺️ Safety Incident Map & Anonymized Heatmap
- **Interactive Map Canvas**: Custom responsive vector/tile map with zoom/pan controls, incident pins, and verified safe points.
- **Severity Color Coding**: Critical (Red), High (Orange), Medium (Yellow), Low (Slate).
- **Incident Category Filters**: Harassment, Stalking, Poor Lighting, Unsafe Area, Assault, Theft.
- **Map & List Views**: Switch between spatial map visualization and chronological incident list.
- **Strict Privacy Protection**: User identities and precise coordinates are blurred/anonymized to protect user privacy.

### 4. 🚨 Incident Reporting
- **Multi-attribute Form**: Incident Type, Severity Level, Address/Landmark, Date/Time, Detailed Description.
- **One-Tap GPS Auto-Fill**: Automatically fills real coordinates.
- **Tracking Ticket Generator**: Generates formal incident IDs (e.g. `INC-2026-5946`).
- **Status Stepper Tracking**: `Submitted` ➔ `Under Review` ➔ `Verified` ➔ `Resolved`.

### 5. 🏥 Verified Nearby Safe Places
- **Real-Time Distance Calculation**: Uses the spherical Haversine formula to compute exact distance in miles/km from user's current GPS location.
- **Categories**:
  - 🚓 24/7 Police Stations & Women Safety Cells
  - 🏥 Hospitals & Emergency Trauma Centers
  - 🛡️ Safe Havens & Crisis Shelters
  - 🚒 Fire & Rescue Stations
- **Direct Dial & Turn-by-Turn Navigation**: 1-tap dialer and external navigation links.

### 6. 👥 Emergency Guardians (Contacts Management)
- Full CRUD management for multiple emergency contacts (Mother, Father, Sister, Brother, Partner, Friend, Guardian).
- Priority ordering (#1, #2, #3) and Primary Contact designation.
- 1-Tap Call & Test SMS triggers.

### 7. 🎙️ Hands-Free Voice Emergency Activation
- Integrated Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`).
- Listens for trigger keywords: *"Help"*, *"Emergency"*, *"Save Me"*, *"SOS"*, *"Police"*.
- Prompts for microphone permissions and provides live transcription feedback.

### 8. 🔔 Notification Center
- Real-time in-app notification drawer for SOS alerts, Safe Journey updates, and local safety advisories.
- System desktop notifications via the Web Notifications API.

### 9. ⚡ Hackathon / Demo Test Mode
- Built-in Test Mode toggle with demo banner.
- Allows 1-click simulation of SOS events, journey overdue timeouts, and localized advisories without sending live external emergency calls.

---

## 🗄️ Database Architecture (SQLite)

| Table | Description |
|---|---|
| `users` | User accounts, PBKDF2 password hashes, salt, phone, privacy settings |
| `emergency_contacts` | User guardians, relationship, phone, priority, primary flag |
| `incidents` | Incident reports, category, severity, coordinates, status, anonymity flag |
| `journeys` | Safe journeys, destination, start/dest coordinates, duration, status |
| `location_sessions` | GPS breadcrumb tracking history for journeys |
| `emergency_events` | SOS distress logs, coordinates, timestamp, notified contacts count |
| `notifications` | In-app alerts, read status, event links |
| `safe_places` | Verified police stations, hospitals, fire stations, and safe havens |

---

## 🚀 Running the Application

### Start the Server
```bash
node server/server.js
```
The server will start on port `3000` (or `process.env.PORT`).

### Run the Automated Test Suite
```bash
node server/test_suite.js
```

### Default Demo Account
- **Email:** `sarah@example.com`
- **Password:** `SafePass123!`
*(Or use the 1-click "🚀 Demo Login as Sarah" button on the login screen).*
