# Engineering Rules & Architectural Constraints

## Project: RakshaSetu
**Document Version:** 1.0.0  
**Authority:** Mandatory Compliance for all contributors and agents  

---

## 1. Design & UI Prohibitions (Absolute Ban)

The following UI patterns and anti-patterns are strictly prohibited from all codebases:

### Visual Styling & Colors
1. **NO Purple-to-Blue Gradients:** Strictly banned. Use solid tactical slate and charcoal backgrounds.
2. **NO Gradient Hero Text:** Strictly banned. Text must be solid, high-contrast white (`#F0F6FC`) or slate gray.
3. **NO Colored Border Cards or Glowing Borders:** Cards must use standard 1px solid subtle borders (`#30363D`).
4. **NO Glassmorphism or Liquid Glass:** No translucent backdrops or blurry overlays (`backdrop-filter: blur()`). Use opaque tactical containers.
5. **NO Low-Contrast Dark Mode:** All text must strictly satisfy WCAG AAA standards (minimum 7:1 contrast ratio against container background).
6. **NO Pure White Blinding Backgrounds:** No full-screen `#FFFFFF` backgrounds.
7. **NO Rainbow or Neon Coloring:** Strictly utilitarian palette: Tactical Dark Slate, Safety Red, Tactical Amber, Operational Green.
8. **NO Grain Over Gradients or Radial Orbs:** Keep surfaces flat, crisp, and clean.

### Typography & Content
9. **NO Emojis in Headings:** Headings must use clean, professional, domain-appropriate engineering nomenclature.
10. **NO Inter, Geist, Space Grotesk, or Instrument Serif Fonts:** Use native operating system fonts (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto`) and clean monospace (`ui-monospace, "Roboto Mono"`).
11. **NO Serif Italic Accents.**
12. **NO Generic Buzzword Marketing Copy:** Avoid phrases like "It's not X, it's Y", fake testimonials, or marketing fluff. Write direct, operational instructions.
13. **NO Excessive Em Dashes:** Keep sentences concise and punctuation standard.
14. **NO Checkmark Bullets or Sparkle Icons:** Use standard HTML lists and functional indicators.

### Layout & Micro-Interactions
15. **NO "3 Icon Boxes in a Row" or Generic Bento Grids:** Use functional data grids, telemetry sidebars, and GIS map layouts.
16. **NO Badges Floating Above Headlines:** Badges belong inside contextual status rows.
17. **NO Lucide Icons Everywhere:** Use functional, minimalist SVG icons only where necessary for clarity.
18. **NO Untouched Default Component Libraries:** All UI elements must be custom-tailored for field-ready mission-critical workflows.
19. **NO Fade-in on Scroll or Cursor-Following Beams:** Emergency actions must be rendered immediately without scroll-blocking delays.
20. **NO Delayed Button Hover Fades:** Emergency buttons must provide instant tactile feedback.

---

## 2. Security & Backend Hardening Rules

All endpoints, services, and data handlers must enforce the following security safeguards:

1. **API Rate Limiting:** Enforce strict rate limits on all endpoints using `express-rate-limit` to prevent brute force and denial of service.
2. **Zero Exposed Secrets:** Environment variables (`.env`) must never be committed or exposed to client-side bundles.
3. **No Default Credentials:** All test and administrative access must use cryptographically secure generated keys.
4. **Restrictive CORS:** Disallow wildcard `*` CORS in production configurations. Whitelist only verified client origins.
5. **Strict Input Sanitization:** All request bodies, query params, and route parameters must be validated to prevent XSS and NoSQL/SQL injection attacks.
6. **Secure File Uploads & Path Traversal Prevention:**
   * Validate MIME types against strict allowlists (`image/png`, `image/jpeg`, `application/pdf`).
   * Sanitize all uploaded filenames; store files under random UUIDv4 names.
   * Disallow any path containing `../` or absolute directory references.
7. **Protection Against SSRF & CSRF:** Disallow unvalidated server-side URL fetches and validate origin headers on state-changing requests.
8. **Broken Object-Level Authorization (BOLA / IDOR):** Incident records and medical dossiers must be accessed only via authorized roles or verified session tokens.
9. **Zero Plaintext PII Over Wireless Channels:** Aadhaar numbers, passport numbers, and raw government credentials must never be broadcast over SMS, BLE, or unencrypted networks. Only truncated SHA-256 DIDs are permitted in transit.
10. **No Exposed Debug Logs or Source Maps:** Production builds must strip source maps and sensitive logging payloads.

---

## 3. Engineering Rigor & Anti-Hallucination Policy

1. **Zero Vaporware Policy:** Every feature described (Ray-Casting, Accelerometer Fall Detection, Compact SMS parsing, QR verification, Audit Ledger) must be implemented with working mathematical and programmatic logic.
2. **Clarification Protocol:** If an instruction or technical requirement contains ambiguity, halt and request clarification rather than making unwarranted assumptions.
3. **Self-Contained Execution:** Provide clear, working commands to run and verify the software locally.
