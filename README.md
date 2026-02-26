# Rick's Watering Hole

> **Educational InfoSec Demo — Controlled Lab Use Only**
> Built for a college information security course to demonstrate watering hole attack techniques.

---

## What Is a Watering Hole Attack?

A watering hole attack is a threat vector where an attacker compromises a website that a target group is known to visit — like a software vendor's download page — and uses it to deliver a payload to unsuspecting visitors. The name comes from predators waiting at a watering hole for prey to come to them, rather than hunting directly.

This project simulates the full attack chain in a safe, controlled environment:

```
Victim visits fake site
  → beacon.js fires (fingerprint logged)           [Phase 1: Recon]
  → exploit.js evaluates target profile             [Phase 2: Targeting]
  → simulated drive-by exploit fires silently       [Phase 3: Exploitation]
  → simulated malware beacons to C2                 [Phase 4: C2 / Persistence]
  → victim downloads "installer" or submits creds   [Phase 5: Exfiltration]
  → attacker sees everything in the admin dashboard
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
│   └── admin.html                # Attacker dashboard (5 panels + kill chain)
├── static/
│   └── js/
│       ├── beacon.js             # Phase 1: visitor fingerprinting
│       └── exploit.js            # Phases 2–4: targeting + exploit sim + C2 beacon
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

### 3. Drive-by Exploit Simulation + C2 Beacon (`exploit.js`)
Fires automatically ~1.2 seconds after page load — **no user interaction required**.

**Phase 2 — Target Profiling:** Scores the visitor against targeting criteria:

| Criterion | Points | Rationale |
|---|---|---|
| Windows platform | +3 | Primary enterprise OS |
| Desktop resolution (≥1024px) | +1 | Filters phones/tablets |
| Chrome or Edge browser | +2 | Dominant corporate browsers |
| Firefox | +1 | |
| US/EU timezone | +1 | Common campaign target regions |
| Cookies enabled | +1 | Filters headless scanners |

Score ≥ 4 = target matched → exploit proceeds. Below threshold = silently aborted.

**Phase 3 — Exploit Delivery (simulated):** If targeted, an exploit attempt is logged to `/api/exploit`. The simulated CVE is chosen based on the detected browser engine:

| Browser | Simulated Exploit |
|---|---|
| Chrome | `V8 JIT heap spray (CVE-2024-sim-0081)` |
| Edge | `Blink renderer OOB read (CVE-2024-sim-0203)` |
| Firefox | `SpiderMonkey type confusion (CVE-2024-sim-0147)` |
| Safari | `WebKit heap corruption (CVE-2024-sim-0312)` |

**Attack concept:** Real watering holes use zero-days or known CVEs to silently compromise browsers without any download prompt or user click.

**Phase 4 — C2 Check-in (simulated):** ~800ms after a successful exploit, a simulated malware beacon fires to `/api/c2` with:
- Unique session ID (random hex, mimics real implant GUID)
- Platform, screen, timezone, language (real browser values)
- Simulated hostname (`DESKTOP-XXXXXX`) and username (locale-derived)
- Implant version and check-in type

The C2 response stub `{"task": "sleep", "interval": 300}` mirrors real C2 protocol design.

**Session guard:** `sessionStorage` prevents the chain from re-running on subsequent page navigations (real malware installs once, not on every page load).

**Attack concept:** After browser exploitation, the implant phones home to the attacker's C2 infrastructure to register the compromised host and receive tasking.

---

### 4. Credential Capture Login Page (`/login`)
A convincing fake account portal with:
- Email + password form with show/hide toggle
- Fake Google and GitHub SSO buttons
- TLS / SOC 2 / ISO 27001 trust badges

**Double-entry trick:** Every submission returns "Invalid email or password" and redirects back to the login page. Victims re-enter their credentials, confirming the capture. Both attempts are logged with an attempt counter (`#1 — first try`, `#2 — re-entered`).

**Attack concept:** Credential harvesting via phishing page embedded in a watering hole.

---

### 5. Payload (`downloads/NetScanPro_Setup.exe`)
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

### 6. Admin Dashboard (`/admin`)
Real-time attacker view. Five panels + stats bar. **Not linked from the public nav** — access directly at `/admin` during demos (in a real attack the panel lives on a separate server).

**Stats bar (7 metrics):** Page Loads · Exploit Attempts · Exploits Hit · C2 Beacons · Downloads · Credentials · Unique IPs

**Traffic Log** — unified event timeline:
- All event types in one table: page_load, exploit, c2, download, credential
- Filter by event type
- Expandable fingerprint data per row

**Exploit Attempts** — targeting + exploit phase log:
- Result (HIT / no match), simulated CVE name, targeting score, matched criteria chips

**C2 Beacons** — simulated malware check-ins:
- Session ID, simulated hostname/username, platform, screen, timezone, implant version

**Credentials** — captured login attempts:
- Plaintext email and password, attempt number (#1 first try / #2 re-entered)

**Kill Chain** — per-IP attack progression view:
- One row per unique source IP
- Five stage badges (RECON → TARGET → EXPLOIT → C2 → EXFIL) lit up if reached
- Pip progress bar showing stages hit out of 5
- First seen / last seen timestamps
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
| `http://localhost:5000/admin` | Attacker dashboard (not linked from public nav) |
| `POST /api/beacon` | Fingerprint collection endpoint |
| `POST /api/exploit` | Drive-by exploit event logging |
| `POST /api/c2` | Simulated malware C2 check-in |

The server also binds to `0.0.0.0` — any machine on the same network can reach it by IP, which is useful for live classroom demos.

---

## Demo Flow

1. Start the server — open `/admin` in one window (instructor view)
2. Send someone the LAN IP (`http://192.168.x.x:5000`) — victim view
3. **Recon:** Their beacon event appears in Traffic Log within ~1 second
4. **Targeting + Exploit:** ~1.2s after page load, an Exploit Attempt appears automatically — no click needed. If they're on Windows/Chrome/Edge, `result=success` and a C2 Beacon fires ~2s in
5. **Kill Chain tab:** Check their IP row — RECON → TARGET → EXPLOIT → C2 should all be lit
6. **Exfil (download):** Have them click Download — payload served and logged
7. **Exfil (creds):** Have them click Sign In and submit any credentials — captured in Credentials panel; EXFIL stage lights up in Kill Chain
8. They re-enter after the "wrong password" error — second attempt logged (#2 re-entered)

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
