# 🛡️ RakshaSetu (रक्षासेतु)
**Next-Generation Mountain Safety, Tourist Geofencing & Multi-Tier Disaster Response System**

---

## ⚡ Quick Start Guide (Kaise Run Karein)

Follow these simple steps to run the entire project on your local machine:

### 1. Prerequisites
- **Node.js** (v18 or higher): [Download Node.js](https://nodejs.org/)
- **Expo Go App** on your smartphone: Download from Google Play Store or Apple App Store.

---

### 2. Installation (Dependencies Install Karein)

Open your terminal in the project root folder:

```bash
# 1. Install root dependencies (Server & Web Console)
npm install

# 2. Install mobile app dependencies
cd mobile
npm install
cd ..
```

---

### 3. Environment Setup (Optional)
Copy `.env.example` to `.env`:
```bash
copy .env.example .env
```
*(Note: If no database credentials are provided, RakshaSetu automatically starts in zero-config offline mode with embedded persistence!)*

---

### 4. Running the Application

#### Step A: Start the Backend & Web Command Consoles
In your root terminal:
```bash
npm start
```
The server will start on port **5000**. Open these links in your browser:

| Portal | URL | Default Role |
| :--- | :--- | :--- |
| 🚨 **Authority Command Console** | [http://localhost:5000/authority](http://localhost:5000/authority) | Regional Police & Disaster Response |
| 📱 **Tourist Web Portal** | [http://localhost:5000/tourist](http://localhost:5000/tourist) | Live Web QR Pass & SOS |
| 🛂 **Trailhead Checkpost Station** | [http://localhost:5000/checkpost](http://localhost:5000/checkpost) | QR Verifier & Headcount Monitor |
| 🛡️ **Super Admin Central Command** | [http://localhost:5000/admin](http://localhost:5000/admin) | System & Authority Management |

#### Step B: Start the Mobile App (React Native / Expo)
Open a second terminal window:
```bash
cd mobile
npx expo start -c
```
- A large QR code will appear in the terminal.
- Open **Expo Go** on your phone and scan the QR code.
- *Tip:* Ensure your laptop and phone are connected to the same Wi-Fi network (or mobile hotspot).

---

## 🔑 Default Login Credentials

| Role | Email / Login ID | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin.hq@rakshasetu.com` | `SuperAdminRaksha2026!` |
| **Regional Authority (Manali HQ)** | `manali.command@rakshasetu.com` | `AuthorityPassword123!` |
| **Checkpost Station** | `cp_kaza_north_trail` | `CheckpostPass2026!` |

---

## 🧪 Running Verification Tests
To run all core cryptographic, geofencing, RBAC, and end-to-end integration test suites:
```bash
npm test
```

---

## 🌟 Key Features
- **Tactical 3-Second Hold SOS**: Designed to prevent accidental triggers while ensuring swift panic dispatch during emergencies.
- **Dynamic Tourist Identity & Medical Triage**: Sends live blood group, emergency contacts, guide name, and medical notes directly from the device to the incident dispatcher.
- **Tactical GIS Operations Grid**: High-resolution topographic elevation contours, street routing, and satellite imagery without third-party API keys or rate-limiting firewalls.
- **Multi-Tier Resilient Failover**: Automatic failover from Tier-1 High-Bandwidth IP to Tier-2 160-Character Compact SMS when cellular signal is low or unavailable.
- **Immutable Incident Audit Ledger**: Chained cryptographic SHA-256 blocks guaranteeing tamper-proof rescue logs.
