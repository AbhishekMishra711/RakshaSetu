# Implementation Plan

## Project: RakshaSetu
**Execution Strategy:** Modular, Parallel-Engineered, Zero-Vaporware  
**Target Completion:** Production-Ready Working Prototype  

---

## 1. Architectural Phases

```
+--------------------------------------------------------------------------+
| PHASE 1: FOUNDATION BACKEND & SECURITY GATEWAY                           |
| - Express.js REST API with input sanitization and rate limiters           |
| - SQLite/In-memory persistent schema & SHA-256 DID generator             |
| - Socket.io real-time event broker & Compact SMS webhook parser          |
| - Tamper-evident SHA-256 audit ledger engine                             |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
| PHASE 2: TOURIST CLIENT (EDGE APP)                                       |
| - Tactical high-contrast UI (No prohibited design patterns)              |
| - Onboarding form & instant Verifiable QR Pass generation                 |
| - On-device Ray-Casting polygonal geofence engine (Offline)              |
| - Motion-gated kinematic GPS polling simulator                           |
| - Real fall anomaly detector (SVM > 2.5g) + 30s audible countdown abort  |
| - 3-Tier failover generator (WebSockets -> Compact SMS -> BLE frame)     |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
| PHASE 3: AUTHORITY COMMAND CONSOLE (TACTICAL WEB)                        |
| - Tactical GIS Map using Leaflet.js and OpenStreetMap                    |
| - Real-time incident triage feed with priority sorting and siren sound   |
| - Proximity-based rescue unit dispatch coordinator                       |
| - Camera/Input-based Basecamp QR Pass scanner & headcount logger         |
| - Audit log view rendering cryptographic hash chains                     |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
| PHASE 4: SYSTEM HARDENING, VALIDATION & DEMO ORCHESTRATION               |
| - Security audit: verify rate limits, CORS, and sanitization             |
| - End-to-end failover tests (Online SOS vs Offline SMS payload)          |
| - Basecamp scan-in and scan-out headcount verification                   |
| - Complete evaluator demo guide & test scenarios                         |
+--------------------------------------------------------------------------+
```

---

## 2. Phase-by-Phase Task Breakdown

### Phase 1: Foundation Backend & Security Gateway
* **Task 1.1:** Initialize Node.js environment with clean dependencies (`express`, `socket.io`, `cors`, `express-rate-limit`, `helmet`, `crypto`).
* **Task 1.2:** Implement database abstraction with tables: `tourists`, `medical_clearances`, `hazard_polygons`, `incidents`, `checkpost_logs`, and `audit_ledger`.
* **Task 1.3:** Build deterministic SHA-256 DID generator endpoint (`POST /api/v1/tourists/register`).
* **Task 1.4:** Construct real-time WebSocket server with rooms for authority dispatchers and tourist telemetry.
* **Task 1.5:** Construct SMS gateway ingestion route (`POST /api/v1/sos/sms-webhook`) to parse compact string payloads: `RS-SOS|DID|LAT,LON|TRIGGER|BAT|BG|PHONE`.
* **Task 1.6:** Implement append-only cryptographic audit hash chaining logic for all incident state transitions.

### Phase 2: Tourist Edge Client
* **Task 2.1:** Build tactical client application layout strictly observing all negative design constraints (high-contrast dark slate `#0D1117`, system fonts, zero gradients, zero emojis in headings).
* **Task 2.2:** Build Onboarding & Registration screen supporting name, age, emergency contacts, guide details, blood group, and medical clearance declarations.
* **Task 2.3:** Implement Client-Side QR Pass rendering with embedded DID and digital signature verification.
* **Task 2.4:** Implement on-device Ray-Casting algorithm (`PointInPolygon`) and seed sample hazardous polygons (e.g. Rohtang Pass Cliff, High-Altitude Avalanche Zone).
* **Task 2.5:** Implement Kinematic GPS Sampling state machine (modulating interval based on velocity).
* **Task 2.6:** Implement Fall Anomaly Detection with live sensor listeners and simulation trigger, connected to a 30-second audible/visual abort modal.
* **Task 2.7:** Implement 3-Tier Network Failover Manager (Tier 1 WebSocket $\rightarrow$ Tier 2 Compact SMS generator $\rightarrow$ Tier 3 BLE beacon packet preview).

### Phase 3: Authority Command Console
* **Task 3.1:** Construct Tactical Operations Dashboard with dual-pane layout (Left: GIS Map; Right: Real-time Incident Triage Queue).
* **Task 3.2:** Integrate Leaflet.js with OpenStreetMap tiles, rendering high-risk danger polygons in semi-transparent red overlays and live rescue units.
* **Task 3.3:** Build Real-time Incident Triage engine with audible alerting and priority-coded badges.
* **Task 3.4:** Build Unit Dispatch modal calculating distance to nearest police/forest patrol units.
* **Task 3.5:** Build Basecamp Checkpost Scanner allowing rangers to scan tourist QR passes, verify medical clearance, and record trail entry/exit timestamps.
* **Task 3.6:** Build Tamper-Proof Audit View displaying verified SHA-256 hash chains for all closed rescue cases.

### Phase 4: System Hardening & Validation
* **Task 4.1:** Verify rate limit headers, CORS restrictions, and input sanitization against malicious payloads.
* **Task 4.2:** Conduct end-to-end simulated rescue runs across Tier 1 (Internet) and Tier 2 (Offline Compact SMS).
* **Task 4.3:** Validate Checkpost entry and exit headcount reconciliation.
* **Task 4.4:** Finalize documentation, run scripts, and evaluation walkthrough.
