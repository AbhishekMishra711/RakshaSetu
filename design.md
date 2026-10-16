# Tactical Design System & UI Specification

## Project: RakshaSetu
**Design Identity:** Mission-Critical Emergency Operations & Tactical Field Response  
**Target Environment:** High-stress emergency management, low-light command centers, and bright direct-sunlight outdoor trails  

---

## 1. Visual Philosophy & Core Directives

RakshaSetu intentionally departs from generic consumer SaaS aesthetics. Because this is an emergency safety and tactical incident response system, the user interface must be:
* **High Contrast & Utilitarian:** Instant legibility under direct sunlight on a mountain trail and under low-light control room conditions.
* **Information Dense & Functional:** Real data, telemetry values, coordinates, and countdown timers take precedence over decorative white space.
* **Zero Decorative Fluff:** No animations that delay critical interactions; zero gratuitous aesthetic tropes.

---

## 2. Color Palette & Contrast Standards

Every color serves an operational safety purpose. No rainbow palettes, no pastel tints, no neon accents.

| Token | Hex Value | Operational Purpose | WCAG Contrast (vs Background) |
| :--- | :--- | :--- | :--- |
| `--bg-base` | `#0D1117` | Root application background (Tactical dark slate) | N/A |
| `--bg-surface` | `#161B22` | Card, container, and sidebar background | 1.3:1 (vs Base) |
| `--bg-elevated` | `#21262D` | Table headers, modal dialogs, and active inputs | 2.1:1 (vs Base) |
| `--border-subtle` | `#30363D` | 1px solid panel and card dividers | 3.5:1 |
| `--text-primary` | `#F0F6FC` | Primary labels, coordinates, and emergency headers | **15.8:1 (Passes AAA)** |
| `--text-secondary`| `#8B949E` | Timestamps, metadata, and guide phone numbers | **7.2:1 (Passes AAA)** |
| `--status-critical`| `#F85149` | Priority 1 Alert, Fall Detected, Geofence Breach | High-vis Red |
| `--status-warning` | `#D29922` | Priority 2 Alert, Degraded Signal, Low Battery | Tactical Amber |
| `--status-nominal` | `#2EA043` | All Clear, Normal Motion, Unit Dispatched | Operational Green |
| `--status-info`    | `#58A6FF` | System notifications and GPS sync status | Tactical Blue |

---

## 3. Typography Hierarchy

To maintain maximum rendering reliability across all operating systems without heavy external font downloads:
* **Primary Body & Interface:** System font stack  
  `font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;`
* **Telemetry, Coordinates, Hashes & Timers:** Monospace stack  
  `font-family: ui-monospace, SFMono-Regular, "Roboto Mono", Menlo, Monaco, Consolas, monospace;`

### Scale:
* **Display Timer / Emergency Header:** 32px / Line height 38px / Bold (700)
* **Section Heading:** 20px / Line height 26px / Semi-bold (600)
* **Card Title & Field Labels:** 14px / Line height 20px / Medium (500)
* **Body Text:** 13px / Line height 18px / Regular (400)
* **Telemetry & Coordinates:** 12px / Monospace / Medium (500)

---

## 4. Component Standards

### 4.1. Incident Triage Cards (Command Center)
* Solid background (`#161B22`), 1px solid border (`#30363D`).
* Left accent border indicates priority (Red for Priority 1, Amber for Priority 2).
* Top row displays: Incident ID, Time Elapsed (`00:04:12 ago`), and Priority Tag.
* Middle row displays: Victim Name, Blood Group, Assigned Guide, Battery Percentage.
* Bottom row displays: Action buttons (`DISPATCH RESCUE`, `CALL GUIDE`, `VIEW GIS`).

### 4.2. Tactical Countdown Modal (Tourist Client)
* Solid high-contrast overlay (`rgba(13, 17, 23, 0.95)`).
* Huge 32px high-visibility digital timer counting down from 30 seconds.
* Prominent, full-width high-contrast button: `I AM OK - CANCEL SOS` (minimum touch target 56px height).

### 4.3. Checkpost QR Pass (Mobile Client)
* Clean, high-density SVG/Canvas QR code with 4px quiet zone.
* Below QR: Monospace DID digest, Blood Group, and Medical Clearance tag.
* Offline verifiable badge: `OFFLINE SIGNATURE: VALID`.

### 4.4. State Loaders
* Dedicated skeleton loaders for table rows and incident cards (`#21262D` pulse) rather than generic spinning wheels.

---

## 5. Strictly Prohibited Design Patterns

The following patterns are banned from all RakshaSetu UI codebases:

1. **NO Purple-to-blue or rainbow gradients:** Only solid tactical tones.
2. **NO Gradient hero text:** All text must be solid high-contrast white or light gray.
3. **NO Emojis in headings or titles:** Use precise technical nomenclature.
4. **NO Inter, Geist, Space Grotesk, or Instrument Serif fonts:** Use native system and monospace fonts.
5. **NO Glassmorphism, blurred backdrops, or liquid glass:** Solid opaque containers only.
6. **NO Colored border cards or rainbow glowing borders.**
7. **NO Low-contrast dark modes:** Strict compliance with 7:1+ contrast ratios.
8. **NO "3 icon boxes in a row" or generic marketing bento grids.**
9. **NO Badges floating above headlines.**
10. **NO Lucide icon spam, sparkle icons, or animated arrows.**
11. **NO Untouched Shadcn UI defaults:** All components are purpose-built for tactical emergency response.
12. **NO Fade-in on scroll, cursor-following lights, or button fading hover delays:** Critical emergency buttons must respond instantaneously.
13. **NO Generic buzzword marketing copy:** Strictly clear, actionable operational instructions.
14. **NO Pure white `#FFFFFF` blinding full-screen backgrounds:** Dark tactical theme optimized for battery saving on OLED screens.
