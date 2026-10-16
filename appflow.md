# Application & User Flow Specification

## Project: RakshaSetu
**Document Type:** End-to-End System Workflow  

---

## 1. High-Level Ecosystem Journey

```
+-------------------------------------------------------------------------------+
| PHASE 1: PRE-JOURNEY ONBOARDING                                               |
| Tourist signs up -> Uploads medical certificate -> Generates Cryptographic Pass |
+-------------------------------------------------------------------------------+
                                       |
                                       v
+-------------------------------------------------------------------------------+
| PHASE 2: TRAILHEAD ENTRY CHECKPOST                                            |
| Forest Ranger scans tourist QR pass -> Offline verification -> Trail Checked-In|
+-------------------------------------------------------------------------------+
                                       |
                                       v
+-------------------------------------------------------------------------------+
| PHASE 3: ACTIVE EXPLORATION & EDGE SENSING                                    |
| Phone runs Adaptive GPS -> Checks offline Geofences -> Listens for Falls      |
+-------------------------------------------------------------------------------+
                                       |
         +-----------------------------+-----------------------------+
         | (Normal Safe Transit)                                     | (Emergency Event)
         v                                                           v
+------------------------------------+      +-----------------------------------+
| PHASE 6: CHECKPOST EXIT            |      | PHASE 4: EMERGENCY INCIDENT       |
| Tourist scans out at trail exit    |      | - Fall Detected (>2.5g)           |
| Headcount cleared safely           |      | - 30-sec Countdown Alert          |
+------------------------------------+      | - Tier 1 -> Tier 2 -> Tier 3 SOS  |
                                            +-----------------------------------+
                                                             |
                                                             v
                                            +-----------------------------------+
                                            | PHASE 5: POLICE COMMAND TRIAGE    |
                                            | - Real-time map alarm pops up     |
                                            | - Dispatch nearest rescue unit    |
                                            | - Victim rescued -> Log hashed    |
                                            +-----------------------------------+
```

---

## 2. Detailed Workflows

### Flow 1: Tourist Onboarding & Verifiable Pass Generation
1. **User Input:** Tourist launches mobile application.
2. **Form Entry:** Tourist submits:
   * Full Legal Name
   * Age and Gender
   * Primary Emergency Contact & Relation
   * Assigned Guide Name & Phone (Optional)
   * Pre-existing Medical Conditions (Allergies, Asthma, Cardiac history)
   * Medical Fitness Certificate file (Optional / Required for high-altitude zones)
3. **Client-Side Crypto:**
   * The client combines user identity parameters and computes a 64-character SHA-256 hash (`DID`).
   * Generates a Verifiable Digital Pass payload containing: `{DID, Name, BloodGroup, MedicalClearance, Timestamp}`.
4. **Offline Pass Storage:** The payload and its rendered 2D QR Code are stored in local storage (`IndexedDB` / `SQLite`).
5. **UI State:** The application transitions to the "Active Travel Mode" dashboard displaying the dynamic QR Pass.

---

### Flow 2: Basecamp Checkpost Verification (Ranger Station)
1. **Ranger Action:** Station guard opens the Checkpost Scanner module on the web/mobile console.
2. **Scan Event:** Camera scans the tourist's physical or screen-rendered QR code.
3. **Verification Logic:**
   * Checks digital signature / hash validity against registered registry.
   * Displays instant status banner:
     * Green Banner: "VERIFIED & CLEARED" (Name, Blood Group, Guide Info, Medical Certificate attached).
     * Red Banner: "INVALID / EXPIRED PASS".
4. **Headcount Registration:** System increments the `Active_On_Trail` counter for that specific national park or trek corridor.

---

### Flow 3: Adaptive Tracking & Offline Geofence Monitoring
1. **Background Service Active:** Phone listens to accelerometer readings at 20 Hz.
2. **Motion State Decision:**
   * If tourist is stationary for > 60 seconds $\rightarrow$ Low-power mode (GPS polled once every 5 minutes).
   * If movement detected $\rightarrow$ Normal mode (GPS polled every 15-30 seconds).
3. **Offline Geofence Evaluation:**
   * On every GPS coordinate update, client runs the Point-in-Polygon (Ray-Casting) routine against cached GeoJSON hazard polygons.
4. **Hazard Event:**
   * If coordinates breach a hazard zone polygon (e.g., active landslide area, sheer cliff perimeter):
     * Phone triggers continuous haptic vibration.
     * High-visibility audio warning sounds: "WARNING: You have entered a restricted danger zone. Turn back immediately."
     * Alert packet cached locally with timestamp.

---

### Flow 4: Passive Fall Detection & Multi-Tier Transmission
```
[Accelerometer Event: SVM > 2.5g]
               |
               v
[Check Immobility for 15 seconds]
   |                          |
   | (Movement Resumed)       | (Zero Motion Confirmed)
   v                          v
[Resume Normal Mode]   [Trigger 30-Second Abort Countdown]
                              |
              +---------------+---------------+
              |                               |
              v (User Presses "I'M OK")        v (Timer Expires / No Response)
        [Abort Distress]                [DISPATCH EMERGENCY SOS]
                                              |
                   +--------------------------+--------------------------+
                   |                          |                          |
                   v (Network OK)             v (No Data / 1-Bar Signal)  v (Total Blackout)
              [TIER 1: WebSockets]       [TIER 2: Compact SMS]      [TIER 3: BLE Relay]
              Instant Cloud Sync         160-char encoded dispatch  Local P2P Beacon
```

1. **Impact Detection:** Sensor measures acceleration vector magnitude $\ge 2.5g$.
2. **Immobility Verification:** Sensor monitors motion variance for 15 seconds. If variance $< 0.05g^2$, fall is confirmed.
3. **Abort Countdown:** Phone initiates a loud 30-second alarm with a prominent on-screen "CANCEL" button.
4. **Transmission Execution:** If countdown completes without user intervention:
   * **Tier 1:** Attempts WebSocket connection to `POST /api/v1/sos`. If HTTP/WSS 200 received within 3 seconds, transmission complete.
   * **Tier 2:** If Tier 1 times out or network is offline, generates Compact SMS string:  
     `RS-SOS|DID|LAT,LON|FALL|BAT42|O+|EM:+919876543210` and invokes SMS dispatcher.
   * **Tier 3:** Activates Bluetooth Low Energy (BLE) peripheral mode, broadcasting the 24-byte emergency frame every 200 ms for nearby devices to catch and store-and-forward.

---

### Flow 5: Police Command Console Triage & Unit Dispatch
1. **Alert Ingestion:** Console receives distress packet via WebSocket or SMS gateway webhook.
2. **Immediate Audio-Visual Triage:**
   * Alarm klaxon triggers in control room.
   * A flashing Priority 1 card appears on the top of the incident triage queue.
   * Map automatically centers and drops a pulsating red pin at the victim's exact GPS coordinate.
3. **Victim Dossier Inspection:** Dispatcher clicks incident card:
   * Displays: Full Name, Age, Blood Group, Medical Conditions (e.g., "Asthma"), Registered Guide contact, Remaining Battery percentage.
4. **Unit Assignment:**
   * System calculates Haversine distance to registered field patrol units (Police Vans, Forest Rangers, Ambulances).
   * Dispatcher selects "Dispatch Unit 2 (ETA: 8 mins)".
   * System pushes coordinates to the selected field responder unit.
5. **Resolution & Cryptographic Closeout:**
   * Responders reach the victim and administer aid.
   * Dispatcher marks ticket as "RESOLVED".
   * System computes SHA-256 block hash tying incident creation, dispatch, and resolution timestamps, appending it to the immutable audit log.
