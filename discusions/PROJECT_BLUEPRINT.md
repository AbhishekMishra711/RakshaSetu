# RakshaSetu  — Project Blueprint & Innovation Architecture

> **A Resilient, Privacy-Preserving Smart Tourist Safety & Incident Response Ecosystem**  

---

## 1. Executive Summary

Standard tourist and personal safety projects often fail evaluations because they rely on a generic design: *a mobile app with a red SOS button that sends an SMS or cloud ping*. In real-world environments, this approach exhibits three fatal flaws:
1. **Network Blackouts:** In valleys, forts, and remote trails, cellular 4G/5G drops completely.
2. **Severe Battery Drain:** Continuous GPS polling drains smartphone batteries in 3–4 hours.
3. **Passive Incapacitation:** If a victim falls, faints, or is injured, they cannot press a manual panic button.

**RakshaSetu** addresses these challenges through a **100% Software Architecture (Smartphone App + Multi-Agency Web Console)** that leverages on-device edge computing, adaptive kinematics, multi-tier communications, and verifiable decentralized identity.

---

## 2. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    1. TOURIST EDGE APP (Smartphone)                     │
│  • Edge Ray-Casting Polygonal Geofence (Runs Offline)                   │
│  • Adaptive Kinematic GPS Polling (Battery Saver)                       │
│  • Passive Sensor Fall & Immobility Anomaly Detector                    │
│  • "Break-Glass" Encrypted Medical & Emergency Profile                  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                 Dynamic 3-Tier Multi-Network Failover
                                     │
        ┌────────────────────────────┼────────────────────────────┐
        │ [Tier 1: High Bandwidth]   │ [Tier 2: 1-Bar Cellular]   │ [Tier 3: 0% Coverage]
        ▼                            ▼                            ▼
  MQTT / WebSocket              Encoded Compact SMS           Peer-to-Peer BLE Relay
  (Real-time Cloud Sync)       (160-char Hex Payload)       (Nearby Phone Mesh Beacon)
        │                            │                            │
        └────────────────────────────┼────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 2. MULTI-AGENCY INCIDENT CONSOLE (Web)                  │
│  • Interactive Tactical GIS Map (Leaflet.js / OpenStreetMap)            │
│  • Automated Triage Engine (Priority 1: Police/EMS | Priority 2: Forest)│
│  • Dynamic Hazard Polygon Management (Landslides, Weather, Curfews)    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              3. BLOCKCHAIN AUDIT & IDENTITY LAYER (Testnet)             │
│  • Verifiable Tourist Digital Pass (DID hash to prevent identity fraud) │
│  • Immutable Incident Audit Ledger (Tamper-proof rescue log timestamps) │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. How RakshaSetu Solves the Core Technical Gaps

### A. The Battery Drain Problem
* **The Flaw in Existing Systems:** Querying GPS continuously every 1–2 seconds draws 15–30 mA, killing a smartphone's battery during an active day of travel.
* **The RakshaSetu Fix (Adaptive Kinematic Sampling):**
  * **Stationary Check:** The phone’s built-in accelerometer detects when the user is resting or sitting. GPS is put into **deep sleep** (0% location drain).
  * **Proximity-Based Sampling:** 
    * If $> 1 \text{ km}$ from any hazard boundary $\rightarrow$ Poll GPS only once every **5–10 minutes**.
    * If $200\text{m} - 1 \text{ km}$ from hazard $\rightarrow$ Poll every **60 seconds**.
    * If $< 200\text{m}$ or inside hazard polygon $\rightarrow$ High-precision polling every **10 seconds**.
  * **Result:** **60% to 75% reduction in battery consumption**, allowing all-day tracking on a single charge.

---

### B. The Network Blackout Problem (Zero Internet)
* **The Flaw in Existing Systems:** Cloud-only apps crash or stall when entering areas without 4G/5G data coverage.
* **The RakshaSetu Fix (3-Tier Automated Failover):**
  1. **Tier 1 (Normal Data):** Lightweight MQTT / WebSocket real-time telemetry to the authority console.
  2. **Tier 2 (No 4G/5G, but 1 Bar 2G/GSM):** If IP handshake fails, the app automatically compiles a **single 160-character compact SMS** containing:
     `[Timestamp | Lat | Long | Battery% | AnomalyCode | EncryptedPassID]`
  3. **Tier 3 (Zero Cellular Towers / Deep Wilderness):**
     * The smartphone activates a **Bluetooth Low Energy (BLE) distress beacon**.
     * Any passing hiker or forest ranger with the RakshaSetu app receives the packet opportunistically (Store-and-Forward). As soon as that second phone reaches network coverage, it relays the stranded tourist's distress packet to the dispatch console.

---

### C. The Inaccurate Geofencing Problem
* **The Flaw in Existing Systems:** Systems use circular radius buffers ($\text{Haversine}$). Real hazards (cliffs, rivers, trails) are irregular non-convex shapes.
* **The RakshaSetu Fix (Offline Non-Convex Ray-Casting):**
  * Hazard zones are stored on the phone as lightweight **GeoJSON polygons**.
  * The smartphone executes the **Ray-Casting (Point-in-Polygon) algorithm locally on the device**.
  * **100% Offline:** The tourist gets an instant vibration and spoken audio warning before walking off a cliff or entering a restricted zone, even in Airplane Mode.

---

### D. The Incapacitation Problem (Zero-Click Distress)
* **The Flaw in Existing Systems:** Manual panic buttons fail if the user is knocked unconscious, suffers hypothermia, or has their phone snatched.
* **The RakshaSetu Fix (Kinematic Anomaly Detection):**
  * Continuous tri-axial accelerometer monitoring detects: **Sudden Freefall / High Impact ($>2.5g$) $\rightarrow$ Followed by a 30-second immobility window**.
  * Triggers a loud 20-second audible/vibration confirmation countdown. If the user does not tap *"I am safe"*, the system automatically fires the SOS.
  * **Covert Manual Trigger:** 4 rapid clicks of the physical power button triggers silent SOS without unlocking the screen.

---

### E. Blockchain: Sovereign Identity & Immutable Audit
* **The Flaw in Existing Systems:** Storing continuous plaintext location logs creates an invasive surveillance apparatus, and rescue response times can be altered in manual logs.
* **The RakshaSetu Fix (Lightweight Smart Contracts on Polygon/Sepolia Testnet):**
  1. **Decentralized Tourist Pass (DID):** Medical allergies, blood group, and emergency contacts are encrypted; only a cryptographic hash is stored on-chain to verify authentic identity without data leakage.
  2. **Emergency Audit Trail:** When an incident is logged, dispatched, and resolved, an immutable timestamped record is committed to the blockchain, ensuring authorities cannot tamper with response accountability logs.

---

## 4. Competitive Differentiation Matrix

| Evaluation Dimension | Standard Final Year Projects | Foundational Papers (Surveyed) | **RakshaSetu (Our System)** |
| :--- | :--- | :--- | :--- |
| **Hardware Requirement** | Often requires custom breadboards | LoRa transceivers [6], RFID gates [4] | **100% Smartphone + Web (Zero extra cost)** |
| **Geofencing Geometry** | Simple circular radius | Circular [9] or Server-computed [1] | **Client-side Non-Convex Polygonal PIP (Offline)** |
| **Battery Life** | 3–4 hours (constant GPS) | Severe drain [1, 9] | **All-Day (Adaptive Kinematic Sampling)** |
| **Network Reliability** | Fails completely on 0 internet | Pure cellular [1, 2] or Pure LoRa [6] | **3-Tier Failover (MQTT $\rightarrow$ SMS $\rightarrow$ BLE Relay)** |
| **Distress Activation** | Manual button click only | Manual panic button [1, 2] | **Dual: Covert Button + Autonomous Fall Detection** |
| **Authority Console** | Mock single-table web page | Isolated police dashboard [1] | **Multi-Agency Triage (Police, EMS, Forest Rangers)** |
| **Identity & Security** | Plaintext database | Centralized [1] or Disconnected [8] | **"Break-Glass" Encryption + Blockchain Audit** |

---

## 5. Technology Stack Selection

* **Mobile Client (Tourist App):** Flutter or React Native (Cross-platform Android/iOS with direct access to Accelerometer, GPS, Background SMS, and BLE).
* **Backend & API:** Node.js (Express/FastAPI) with WebSockets/MQTT for real-time bi-directional telemetry.
* **Authority Console (Web):** Modern Web Dashboard + **Leaflet.js / OpenStreetMap** (Free, open-source, zero Google Maps billing limits).
* **Blockchain Layer:** Solidity Smart Contract deployed on **Polygon Amoy or Sepolia Testnet** (viewable on public blockchain explorers).

---

## 6. Phased Implementation Roadmap

* **Phase 1 (Core Prototype):** Leaflet authority dashboard + Mobile app with offline polygon hazard detection & manual SOS dispatch.
* **Phase 2 (Resilience & Sensors):** Accelerometer fall detection + Adaptive kinematic GPS throttling + Automatic SMS fallback.
* **Phase 3 (Enterprise & Polish):** Multi-agency triage routing + Solidity smart contract on testnet + BLE peer-to-peer breadcrumbs.

---
*Document prepared for team discussion, guide review, and major project viva presentation.*
