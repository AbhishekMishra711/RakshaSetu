# Product Requirement Document (PRD)

## Project: RakshaSetu
**System Classification:** Mission-Critical Tourist Safety and Incident Response Ecosystem  
**Target Environment:** High-risk, remote, mountainous, and dense heritage tourism corridors  

---

## 1. Problem Statement & Background

Standard tourist safety applications fail during real emergencies due to four systemic bottlenecks:
1. **Network Blackouts:** Remote valleys, mountain passes, and dense forests experience complete cellular 4G/5G signal drops. Traditional cloud-dependent apps fail to transmit distress coordinates.
2. **Battery Depletion:** High-frequency satellite navigation (GPS) polling draws continuous high current, draining smartphone batteries within 3 to 4 hours of wilderness exploration.
3. **Passive Incapacitation:** Victims of falls, avalanches, altitude sickness, or severe injuries cannot manually press physical or UI-based panic buttons.
4. **Identity & Logistical Friction:** Traditional paper-based checkpost registers cause long queues and provide zero real-time accountability regarding which tourists remain stranded on active trails after sunset.

---

## 2. Product Objectives

RakshaSetu provides an end-to-end, resilient, software-driven safety ecosystem comprising a client mobile application and a multi-agency command console.

### Key Objectives:
* Ensure continuous distress signaling even during total cellular network blackout via automated multi-tier failover.
* Extend tourist smartphone battery life by at least 3x through kinematic motion-gated location polling.
* Provide automated passive emergency triggering for incapacitated or fallen tourists.
* Protect tourist privacy by utilizing anonymized cryptographic Decentralized Identifiers (DIDs) instead of exposing raw identity credentials across transmission channels.
* Enable rapid, paperless verification of tourists, registered guides, and mandatory medical fitness clearances at checkpoints.
* Deliver a tactical, low-latency command dashboard for police, forest rangers, and medical personnel with automated incident triage and verifiable rescue logs.

---

## 3. User Personas

### Persona 1: The Traveler / Trekker (Primary User)
* **Profile:** Domestic or international tourist traversing high-altitude trails, historical sites, or remote sanctuaries.
* **Needs:** Reliable SOS trigger, battery preservation, offline hazard warnings, paperless checkpost pass.
* **Pain Points:** Low phone battery, zero signal in valleys, language barriers with local authorities.

### Persona 2: Checkpost Ranger / Basecamp Official
* **Profile:** Forest guard or municipal officer stationed at trailheads or park entry gates.
* **Needs:** Rapid verification of tourist identity, guide authorization, and medical clearance without paper registers; tracking daily entry and exit headcount.
* **Pain Points:** Intermittent connectivity, fraud/forgery in paper permits, missing tourists remaining unaccounted for after dusk.

### Persona 3: Law Enforcement & Search-and-Rescue (SAR) Dispatcher
* **Profile:** Control room operator monitoring regional incident feeds.
* **Needs:** Immediate tactical situational awareness, exact victim coordinates, automated priority triage, proximity-based unit assignment.
* **Pain Points:** Duplicate reports, vague victim locations, inability to verify whether dispatched units reached the scene.

---

## 4. Functional Requirements

### Module 1: Tourist Registration & Identity Pass
* **FR 1.1 - Onboarding Data Capture:** The client must collect full name, age, gender, primary emergency contact, secondary emergency contact, registered tourist guide name and contact (optional), and identification document metadata.
* **FR 1.2 - Medical Clearance Upload:** The client must allow tourists to declare pre-existing medical conditions (asthma, cardiac, allergies, blood group) and upload medical fitness certificates for high-altitude zones.
* **FR 1.3 - Cryptographic DID Generation:** Upon registration, the system must compute a deterministic SHA-256 cryptographic hash representing the tourist identity record.
* **FR 1.4 - Verifiable QR Pass:** The client must render an offline-capable QR code encoding the DID, name, blood group, medical clearance status, and digital signature.

### Module 2: Battery-Optimized Kinematic Tracking & Offline Geofencing
* **FR 2.1 - Adaptive Kinematic Polling:** The client must monitor on-device accelerometer thresholds to classify tourist state (Stationary vs Moving). When stationary, GPS sampling interval must reduce to 5 minutes; when in active transit, interval increases to 15 seconds.
* **FR 2.2 - On-Device Polygonal Geofencing:** The client must store regional hazard boundaries (GeoJSON polygons) in local storage and execute the Point-in-Polygon (Ray-Casting) algorithm locally without network connectivity.
* **FR 2.3 - Proximity Warning Alerts:** If coordinates enter or approach within 50 meters of a high-risk polygon (cliff, flood zone, restricted reserve), the client must trigger immediate local audio and haptic warnings.

### Module 3: Anomaly Detection & Emergency Failover
* **FR 3.1 - Passive Fall & Immobility Detection:** The client must detect high-G acceleration spikes (>2.5g) followed by continuous zero-motion states (>15 seconds).
* **FR 3.2 - False Alarm Mitigation Window:** Upon fall detection, the client must trigger an audible 30-second countdown alert allowing conscious users to manually abort before dispatch.
* **FR 3.3 - Manual SOS Trigger:** The client must provide a 1-tap manual panic button and a hardware key shortcut (triple volume click).
* **FR 3.4 - Dynamic 3-Tier Failover:**
  * *Tier 1 (High Bandwidth):* Direct WebSocket / REST API dispatch to command server.
  * *Tier 2 (Degraded/Low Bandwidth):* Automated dispatch of a compact, 160-character encoded SMS payload containing `[RS-SOS|DID|LAT|LON|TYPE]`.
  * *Tier 3 (Zero Cellular Coverage):* Transition to Bluetooth Low Energy (BLE) emergency beacon broadcast and localized store-and-forward relay.

### Module 4: Multi-Agency Tactical Command Console
* **FR 4.1 - Tactical GIS Dashboard:** Interactive map interface rendering active tourist density, high-risk hazard zones, and active rescue unit locations using OpenStreetMap / Leaflet.js.
* **FR 4.2 - Real-Time Alert Triage:** Inbound distress packets must trigger immediate visual alerts and audible alarms, categorized by priority (Priority 1: Unconscious/Fall; Priority 2: Geofence Breach; Priority 3: Manual Panic).
* **FR 4.3 - Unit Dispatch Engine:** The console must calculate the nearest available response unit (Police, Forest Ranger, Medical EMS) and assign the ticket.
* **FR 4.4 - Basecamp Checkpost Scanner:** The console must provide a camera-based QR scanner module to authenticate tourist passes, verify guide pairing, validate medical clearance, and record trailhead entry/exit timestamps.
* **FR 4.5 - Tamper-Proof Audit Trail:** All incident milestones (Trigger Time, Reception Time, Dispatch Time, Resolution Time) must be recorded in an append-only, cryptographically linked audit ledger.

---

## 5. Non-Functional Requirements

* **Performance:** Emergency alert ingestion and dashboard rendering latency must remain below 1000 ms over active internet connections.
* **Reliability:** The client app must operate completely offline for geofencing, QR presentation, and local fall detection.
* **Security & Privacy:** Personal documents (Aadhaar, Passport) and medical records must never be broadcast over plaintext wireless channels. Only anonymous cryptographic identifiers are transmitted over the air.
* **Battery Consumption:** Background operation must consume less than 3% smartphone battery per hour in active tracking mode.
* **Usability & Visibility:** Tactical user interfaces must maintain high contrast ratios (minimum 7:1) for legibility in bright sunlight and dark field conditions.

---

## 6. Success Metrics & KPIs

1. **Detection Accuracy:** Fall and immobility detection accuracy > 95% with false alarm cancellation rate measured.
2. **Battery Longevity:** Minimum 12 hours of active monitoring on a standard 4000mAh smartphone battery.
3. **Failover Efficiency:** 100% failover transition from WebSockets to Compact SMS within 5 seconds of network loss.
4. **Checkpost Throughput:** Average tourist check-in time reduced from 90 seconds (manual register) to under 3 seconds (QR scan).
