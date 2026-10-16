# Database & Data Schema Specification

## Project: RakshaSetu
**Document Version:** 1.0.0  

---

## 1. Database Entities & Tables

### 1.1. Table: `tourists`
Stores registered tourist identities and primary contact details.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | Internal UUIDv4 |
| `did` | VARCHAR(64) | UNIQUE, NOT NULL | SHA-256 Cryptographic Identity Hash |
| `full_name` | VARCHAR(120) | NOT NULL | Legal name of traveler |
| `age` | INTEGER | NOT NULL | Age (1-120) |
| `gender` | VARCHAR(10) | NOT NULL | MALE / FEMALE / OTHER |
| `blood_group` | VARCHAR(5) | NOT NULL | e.g., A+, O-, B+, AB+ |
| `emergency_phone_1`| VARCHAR(20) | NOT NULL | Primary contact phone number |
| `emergency_relation_1`| VARCHAR(50)| NOT NULL | e.g., Parent, Spouse |
| `emergency_phone_2`| VARCHAR(20) | NULL | Secondary contact phone number |
| `guide_name` | VARCHAR(120) | NULL | Registered guide full name |
| `guide_phone` | VARCHAR(20) | NULL | Registered guide contact phone |
| `doc_type` | VARCHAR(20) | NOT NULL | AADHAAR / PASSPORT / PAN / VOTER_ID |
| `doc_hash` | VARCHAR(64) | NOT NULL | SHA-256 hash of document number |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Registration timestamp |

---

### 1.2. Table: `medical_clearances`
Stores medical fitness certifications and declared conditions.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | UUIDv4 |
| `tourist_did` | VARCHAR(64) | FOREIGN KEY -> tourists(did) | Reference to tourist |
| `pre_existing_conditions`| TEXT | NULL | Comma-separated list (e.g. Asthma, Hypertension) |
| `allergies` | TEXT | NULL | e.g. Penicillin, Peanuts |
| `doctor_name` | VARCHAR(120) | NULL | Certifying physician |
| `certificate_file_path`| VARCHAR(255)| NULL | Sanitized stored file path |
| `certificate_hash`| VARCHAR(64) | NULL | SHA-256 hash of uploaded document |
| `clearance_status`| VARCHAR(20) | DEFAULT 'VERIFIED' | PENDING / VERIFIED / REJECTED |
| `verified_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Verification timestamp |

---

### 1.3. Table: `hazard_polygons`
Stores high-risk geographic perimeters for offline and server-side geofencing.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | UUIDv4 |
| `zone_name` | VARCHAR(100) | NOT NULL | e.g., "Rohtang Cliff Perimeter" |
| `hazard_type` | VARCHAR(30) | NOT NULL | CLIFF / LANDSLIDE / FLOOD / WILDLIFE / CURFEW |
| `severity` | VARCHAR(10) | NOT NULL | HIGH / CRITICAL / FATAL |
| `polygon_geojson`| JSON / TEXT | NOT NULL | Array of [lat, lng] coordinates forming closed polygon |
| `is_active` | BOOLEAN | DEFAULT TRUE | Zone operational status |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last update timestamp |

---

### 1.4. Table: `incidents`
Tracks active and historical emergency rescue events.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | e.g. "INC-2026-001" |
| `tourist_did` | VARCHAR(64) | FOREIGN KEY -> tourists(did) | Distress caller |
| `priority` | INTEGER | NOT NULL | 1 (Critical), 2 (High), 3 (Medium) |
| `trigger_type` | VARCHAR(30) | NOT NULL | MANUAL_SOS / FALL_DETECTED / GEOFENCE_BREACH |
| `latitude` | FLOAT | NOT NULL | GPS Latitude |
| `longitude` | FLOAT | NOT NULL | GPS Longitude |
| `battery_level` | INTEGER | NOT NULL | Battery percentage (0-100) |
| `failover_tier` | VARCHAR(10) | NOT NULL | TIER_1_IP / TIER_2_SMS / TIER_3_BLE |
| `status` | VARCHAR(25) | DEFAULT 'DISPATCH_PENDING' | DISPATCH_PENDING / EN_ROUTE / ON_SITE / RESOLVED |
| `assigned_unit` | VARCHAR(100) | NULL | Assigned unit name / callsign |
| `dispatched_at` | TIMESTAMP | NULL | Time unit was dispatched |
| `resolved_at` | TIMESTAMP | NULL | Time incident was closed |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Trigger reception time |

---

### 1.5. Table: `checkpost_logs`
Records entry and exit timestamps at trailheads and ranger stations.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(36) | PRIMARY KEY | UUIDv4 |
| `tourist_did` | VARCHAR(64) | FOREIGN KEY -> tourists(did) | Tourist |
| `checkpost_name`| VARCHAR(100) | NOT NULL | e.g., "Kedarnath Basecamp Gate 1" |
| `action` | VARCHAR(10) | NOT NULL | ENTRY / EXIT |
| `ranger_id` | VARCHAR(50) | NOT NULL | Officer ID who performed scan |
| `timestamp` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Scan timestamp |

---

### 1.6. Table: `audit_ledger`
Append-only cryptographic record ensuring non-repudiation of rescue actions.

| Field | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `index` | INTEGER | PRIMARY KEY AUTOINCREMENT | Monotonically increasing sequence |
| `incident_id` | VARCHAR(36) | NOT NULL | Reference to incident |
| `action_type` | VARCHAR(50) | NOT NULL | INCIDENT_CREATED / UNIT_DISPATCHED / RESOLVED |
| `payload_hash` | VARCHAR(64) | NOT NULL | SHA-256 of the action event data |
| `prev_hash` | VARCHAR(64) | NOT NULL | Hash of the previous block in chain |
| `current_hash`| VARCHAR(64) | NOT NULL | SHA-256(prev_hash + payload_hash + timestamp) |
| `timestamp` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Immutable creation time |

---

## 2. API JSON Schemas & Payloads

### 2.1. Request: `POST /api/v1/tourists/register`
```json
{
  "full_name": "Abhishek Mishra",
  "age": 22,
  "gender": "MALE",
  "blood_group": "O+",
  "emergency_phone_1": "+919876543210",
  "emergency_relation_1": "Father",
  "guide_name": "Suresh Sharma",
  "guide_phone": "+919822001122",
  "doc_type": "AADHAAR",
  "doc_number": "XXXX-XXXX-1234",
  "pre_existing_conditions": "Asthma",
  "allergies": "None"
}
```

### 2.2. Response: Verifiable DID & Pass Payload
```json
{
  "status": "SUCCESS",
  "did": "8f9b2c1a4e6d3a8b7c5e2f1049a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0",
  "qr_pass_payload": {
    "v": 1,
    "did": "8f9b2c1a4e6d3a8b7c5e2f1049a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0",
    "name": "Abhishek Mishra",
    "bg": "O+",
    "med": "CLEARED",
    "guide": "+919822001122",
    "issued_at": 1791484800000,
    "sig": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  }
}
```

---

## 3. Compact Low-Bandwidth Formats

### 3.1. Compact SMS Format (Tier 2)
```
RS-SOS|{DID_SHORT}|{LAT},{LON}|{TRIGGER}|BAT{LVL}|{BG}|EM:{PHONE}
```
**Concrete Example:**
```
RS-SOS|8f9b2c1a|18.9224,72.8346|FALL|BAT42|O+|EM:+919876543210
```
Total characters: 64 bytes (Safe under the 160-character GSM limit).

### 3.2. Binary BLE Emergency Frame (Tier 3)
Fixed 24-byte struct:
```
[0..0]   uint8   Header = 0xAA
[1..1]   uint8   Trigger Code (0x01: Manual, 0x02: Fall, 0x03: Geofence)
[2..9]   uint64  DID Prefix (First 8 bytes of SHA-256 digest)
[10..13] float32 Latitude (IEEE 754)
[14..17] float32 Longitude (IEEE 754)
[18..21] uint32  Unix Timestamp
[22..23] uint16  CRC-16 Error Checksum
```
