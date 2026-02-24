# Rick's Watering Hole

> **Educational InfoSec Demo — Controlled Lab Use Only**
> Built for a college information security course to demonstrate watering hole attack techniques.

---

## What Is a Watering Hole Attack?

A watering hole attack is a threat vector where an attacker compromises a website that a target group is known to visit — like a software vendor's download page — and uses it to deliver a payload to unsuspecting visitors. The name comes from predators waiting at a watering hole for prey to come to them, rather than hunting directly.

This project simulates the full attack chain in a safe, controlled environment:

```
Victim visits fake site → beacon fires (fingerprint logged) → victim downloads "installer"
     → payload executes → attacker sees everything in admin dashboard
```

---

## Project Structure

```
.
├── app.py                        # Flask backend — all routes and DB logic
├── requirements.txt
├── templates/
│   ├── index.html                # Fake software vendor landing page
│   ├── login.html                # Credential capture / phishing login page
│   └── admin.html                # Attacker C2 dashboard
├── static/
│   └── js/
│       └── beacon.js             # Visitor fingerprinting script
└── downloads/
    └── NetScanPro_Setup.py       # Payload source (compile to .exe before use)
```

---

## Components

### 1. Fake Vendor Landing Page (`/`)
Impersonates a legitimate network security software vendor ("NetScan Pro by Meridian Security Tools LLC"). Includes:
- Convincing product copy, feature grid, fake reviews, star ratings
- Fake checksums, VirusTotal "0/72 clean" badge, EV code-signing trust signals
- Download buttons for Windows / Linux / macOS

**Attack concept:** Trust exploitation — victims believe they are on a legitimate site.

---

### 2. JS Beacon (`beacon.js`)
Fires silently on page load. Collects and POSTs to `/api/beacon`:

| Field | Value collected |
|---|---|
| `screen` | Width, height, available resolution |
| `timezone` | IANA timezone string |
| `language` | Browser/OS language |
| `platform` | OS platform string |
| `cookies` | Cookie support enabled |
| `doNotTrack` | DNT header value |
| `colorDepth` | Display color depth |
| `plugins` | First 10 browser plugin names |
| `referrer` | Where the victim came from |

**Attack concept:** Drive-by fingerprinting — victim is profiled before any interaction.

---

### 3. Credential Capture Login Page (`/login`)
A convincing fake account portal with:
- Email + password form with show/hide toggle
- Fake Google and GitHub SSO buttons
- TLS / SOC 2 / ISO 27001 trust badges

**Double-entry trick:** Every submission returns "Invalid email or password" and redirects back to the login page. Victims re-enter their credentials, confirming the capture. Both attempts are logged with an attempt counter (`#1 — first try`, `#2 — re-entered`).

**Attack concept:** Credential harvesting via phishing page embedded in a watering hole.

---

### 4. Payload (`downloads/NetScanPro_Setup.exe`)
Compiled from `NetScanPro_Setup.py` using PyInstaller. When executed:

1. **Actual payload:** Opens [Never Gonna Give You Up](https://www.youtube.com/watch?v=dQw4w9WgXcQ) in the default browser (harmless Rick Roll)
2. **Educational content:** Source contains annotated pseudocode walking through each stage a real RAT would execute:

| Stage | Technique |
|---|---|
| 0 | Sandbox / VM / debugger detection; UAC bypass via fodhelper |
| 1 | Persistence via `HKCU\Run` registry key, cron job, macOS LaunchAgent |
| 2 | Host enumeration — hostname, user, OS, AV products, domain, network interfaces |
| 3 | Encrypted C2 check-in over HTTPS with Diffie-Hellman session key |
| 4 | RAT command loop — remote shell, file upload/download, screenshot, keylogger, lateral movement, pass-the-hash |

**Attack concept:** Trojanized installer — victim runs what they believe is legitimate software.

---

### 5. Admin Dashboard (`/admin`)
Real-time attacker C2 view. Two panels:

**Traffic Log** — all beacon and download events:
- Timestamp, IP, event type, referrer, user agent
- Expandable browser fingerprint per visitor
- Filter by: All / Page Loads / Downloads / Login Events

**Credentials** — captured login attempts:
- Plaintext email and password
- Attempt number (first try vs. re-entered)
- IP and user agent
- Auto-refreshes every 15 seconds

---

## Setup

### Requirements
- Python 3.x
- Flask

```bash
pip install -r requirements.txt
```

### Build the payload
The `.exe` is excluded from the repo. Rebuild it with:
```bash
pyinstaller --onefile --noconsole --name NetScanPro_Setup downloads/NetScanPro_Setup.py
cp dist/NetScanPro_Setup.exe downloads/
```

### Run
```bash
python app.py
```

| URL | Purpose |
|---|---|
| `http://localhost:5000/` | Fake vendor landing page |
| `http://localhost:5000/login` | Credential capture page |
| `http://localhost:5000/download` | Serves the payload `.exe` |
| `http://localhost:5000/admin` | Attacker dashboard |

The server also binds to `0.0.0.0` — any machine on the same network can reach it by IP, which is useful for live classroom demos.

---

## Demo Flow

1. Start the server — open the admin dashboard in one window
2. Send someone the LAN IP (`http://192.168.x.x:5000`)
3. Watch their beacon event appear in the Traffic Log within seconds
4. Have them click Download — the `.exe` is served and logged
5. They run the installer — Rick Roll fires; download event confirmed
6. Have them click Sign In and submit any credentials — credentials appear in the Credentials panel
7. They re-enter after the "wrong password" error — second attempt logged

---

## What This Is Not

- Not functional malware — the payload does nothing harmful
- Not a production tool — uses Flask's development server, SQLite, no auth on `/admin`
- Not for use outside a controlled lab environment

---

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | Python, Flask |
| Database | SQLite (via `sqlite3`) |
| Frontend | Vanilla HTML / CSS / JS |
| Payload | Python → PyInstaller `.exe` |
| Fonts | Outfit, DM Sans, JetBrains Mono |
