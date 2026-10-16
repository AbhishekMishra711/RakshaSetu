# Technical Specification Document

## Project: RakshaSetu
**Document Version:** 1.0.0  
**Status:** Approved for Implementation  

---

## 1. System Architecture

RakshaSetu implements a distributed, three-tier architecture:
1. **Edge Client Tier (Tourist Application):** Offline-first mobile/web application with on-device sensor processing, local spatial computation, and multi-bearer network management.
2. **Ingestion & Real-Time Gateway Tier (Backend Server):** Node.js runtime exposing authenticated REST endpoints, WebSocket channels, and SMS webhook ingestion.
3. **Command & Triage Tier (Authority Console):** Tactical GIS dashboard utilizing Leaflet.js with low-latency event synchronization.

```
+--------------------------------------------------------------------+
|                   1. TOURIST EDGE CLIENT (SMARTPHONE)              |
|                                                                    |
|  [Kinematic Engine]         [Offline Geo Engine]    [Pass Engine]  |
|  - Accelerometer Vector     - Point-in-Polygon      - SHA-256 DID  |
|  - Adaptive Polling Rate    - Local GeoJSON         - QR Generator |
|                                                                    |
|  [Distress Engine]                                                 |
|  - Fall Detector (SVM > 2.5g) -> 30s Countdown                     |
+--------------------------------------------------------------------+
                                 |
                 Dynamic 3-Tier Multi-Network Failover
                                 |
        +------------------------+------------------------+
        | Tier 1: IP Network     | Tier 2: SMS Gateway    | Tier 3: BLE Relay
        v                        v                        v
+------------------+     +------------------+     +------------------+
| WebSocket (WSS)  |     | Cellular SMS     |     | Bluetooth Beacon |
| Port: 5000       |     | 160-Char Compact |     | UUID: 0xFD6F     |
+------------------+     +------------------+     +------------------+
        |                        |                        |
        +------------------------+                        |
                                 |                        v
                                 |                [Nearby Tourist /
                                 |                 Ranger Smartphone]
                                 v                        |
+---------------------------------------------------+     | (Store & Forward)
|            2. BACKEND & GATEWAY TIER              |<----+
|                                                   |
|  - Express.js HTTP Server                         |
|  - Socket.io Real-Time Event Broker               |
|  - Input Validation & Rate Limiter                |
|  - SHA-256 Immutable Audit Ledger Engine          |
|  - SQLite / In-Memory Persistent Store            |
+---------------------------------------------------+
                         |
                         v
+---------------------------------------------------+
|            3. AUTHORITY COMMAND CONSOLE           |
|                                                   |
|  - Tactical GIS Map (Leaflet.js + OpenStreetMap)  |
|  - Real-Time Priority 1/2/3 Incident Triage       |
|  - QR Code Checkpost Scanner & Headcount Tracker  |
|  - Unit Dispatch Coordinator                      |
+---------------------------------------------------+
```

---

## 2. Computational Algorithms & Mathematical Formulations

### 2.1. Signal Vector Magnitude (SVM) for Fall Detection
The client continuously samples on-device 3-axis accelerometer readings at 20 Hz:
$$SVM(t) = \sqrt{a_x^2(t) + a_y^2(t) + a_z^2(t)}$$

* **Phase 1 (Impact Threshold):** If $SVM(t) > 2.5g$ (where $1g \approx 9.81\text{ m/s}^2$), enter *Potential Anomaly State*.
* **Phase 2 (Immobility Verification):** For interval $t \in [t_{\text{impact}}, t_{\text{impact}} + 15\text{ s}]$, compute movement variance $\sigma^2(SVM)$. If $\sigma^2 < 0.05g^2$, confirm physical incapacitation.
* **Phase 3 (Abort Window):** Launch 30-second audible and haptic countdown. If no user cancel event is received, trigger distress protocol.

### 2.2. Adaptive Kinematic GPS Polling Rate
To eliminate battery drain while preserving tracking fidelity:
* Calculate mean velocity $v = \Delta d / \Delta t$ over a rolling 60-second window.
* **State 0 (Stationary, $v < 0.5\text{ m/s}$):** Set location polling interval $T_{\text{poll}} = 300\text{ seconds}$ (5 minutes).
* **State 1 (Pedestrian Transit, $0.5 \le v \le 2.5\text{ m/s}$):** Set location polling interval $T_{\text{poll}} = 30\text{ seconds}$.
* **State 2 (High Velocity / Vehicle Transit, $v > 2.5\text{ m/s}$):** Set location polling interval $T_{\text{poll}} = 10\text{ seconds}$.

### 2.3. Point-in-Polygon (PIP) Ray-Casting Algorithm
Evaluates whether coordinate $P(x_0, y_0)$ resides within a restricted hazard polygon with vertices $V = \{v_1, v_2, \dots, v_n\}$:
* Cast a horizontal semi-infinite ray from $(x_0, y_0)$ in the positive x-direction: $R = \{(x, y_0) \mid x \ge x_0\}$.
* Count the total number of intersections $k$ between ray $R$ and polygon edges $(v_i, v_{i+1})$.
* **Rule:** If $k \equiv 1 \pmod 2$, point is inside the hazard zone $\implies$ Fire proximity perimeter alert. If $k \equiv 0 \pmod 2$, point is outside.

### 2.4. Cryptographic DID Generation
Tourist records are hashed deterministically to prevent exposure of raw government identity numbers:
$$DID = \text{SHA-256}(Name \mathbin{\Vert} DocID \mathbin{\Vert} DOB \mathbin{\Vert} Salt)$$
The resulting 64-character hexadecimal digest serves as the primary foreign key across public networks.

---

## 3. Communication Protocols & Payloads

### 3.1. Tier 1: Real-Time WebSocket Protocol
* **Endpoint:** `wss://{HOST}/socket.io`
* **Event: `tourist:sos` (Client to Server)**
```json
{
  "did": "8f9b2c1a4e6d3a8b",
  "coordinates": {
    "latitude": 18.9224,
    "longitude": 72.8346,
    "accuracy": 4.5
  },
  "trigger_type": "FALL_DETECTED",
  "battery_level": 42,
  "timestamp": 1791484800000
}
```

* **Event: `incident:broadcast` (Server to Authority Console)**
```json
{
  "incident_id": "INC-2026-9041",
  "priority": 1,
  "did": "8f9b2c1a4e6d3a8b",
  "victim_summary": {
    "name": "Abhishek Mishra",
    "blood_group": "O+",
    "emergency_phone": "+919876543210",
    "medical_conditions": "Asthma",
    "guide_assigned": "Suresh Sharma (+919822001122)"
  },
  "location": {
    "lat": 18.9224,
    "lng": 72.8346
  },
  "trigger": "FALL_DETECTED",
  "status": "DISPATCH_PENDING",
  "created_at": "2026-10-09T01:15:00Z"
}
```

### 3.2. Tier 2: Compact Encoded SMS Format
Designed to fit well within the standard 160-character GSM 7-bit single SMS boundary:
```
RS-SOS|8f9b2c1a|18.9224,72.8346|FALL|BAT42|O+|EM:+919876543210
```
* **Payload Length:** ~64 characters.
* **Overhead:** 0% IP stack overhead; operable over 1-bar 2G/GSM channels.

### 3.3. Tier 3: BLE Emergency Beacon Specification
* **Advertising Protocol:** Manufacturer Specific Data / Eddystone-like frame format.
* **Service UUID:** `0xFD6F`
* **Frame Content (24 bytes):**
  * Byte 0: Packet Header `0xAA`
  * Byte 1: Trigger Code (`0x01` = Manual, `0x02` = Fall, `0x03` = Geofence Breach)
  * Bytes 2–9: First 8 bytes of DID
  * Bytes 10–17: IEEE 754 Float32 Latitude & Longitude
  * Bytes 18–21: Unix Timestamp (uint32)
  * Bytes 22–23: CRC-16 Checksum

---

## 4. Security & Hardening Architecture

1. **Input Sanitization:** All incoming requests parsed via strict schemas. Query parameters and body fields sanitized against injection and XSS payloads.
2. **API Rate Limiting:**
   * General endpoints: 100 requests per 15 minutes per IP.
   * Emergency endpoints: 30 requests per minute per IP to accommodate burst alerts without starvation.
3. **CORS Policy:** Strict origin restriction; wildcard `*` origins prohibited in production deployments.
4. **Zero Raw PII Broadcast:** In Tier 2 and Tier 3 offline transmissions, raw Aadhaar and Passport identifiers are never included. Only the truncated DID hash is broadcast.
5. **Path Traversal Protection:** Medical document uploads sanitized; filenames replaced with UUIDv4 hashes; MIME-type validated against allowlist (`application/pdf`, `image/jpeg`, `image/png`).
6. **Immutable Audit Ledger:** Every incident state change appends a record with:
   $$Hash_n = \text{SHA-256}(Hash_{n-1} \mathbin{\Vert} IncidentID \mathbin{\Vert} State \mathbin{\Vert} Timestamp)$$
   Ensures tamper-evident accountability for police response records.
