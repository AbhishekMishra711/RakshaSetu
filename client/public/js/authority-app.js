/**
 * RakshaSetu - Multi-Agency Incident & Command Console Controller
 * Features Hierarchical Role-Based Access Control (Admin, Regional Authorities, Checkposts),
 * Leaflet GIS Tactical Map with 10-Point GPS Breadcrumbs Trail,
 * Real Working HTML5 Camera Scanner, Hazard Polygons CRUD, and Checkpost Station Management.
 */

class AuthorityApp {
  constructor() {
    this.socket = null;
    this.map = null;
    this.mapTileLayer = null;
    this.incidentMarkers = {};
    this.unitMarkers = {};
    this.polygonLayers = [];
    this.touristMarkers = {};
    this.touristBreadcrumbPolylines = {};

    this.incidents = [];
    this.units = [];
    this.hazards = [];
    this.tourists = [];
    this.authorities = [];
    this.checkposts = [];
    this.checkpostLogs = [];

    this.audioContext = null;
    this.triageFilter = 'NEW';
    this.html5QrCode = null;
    this.isCameraScanning = false;

    // RBAC Session State
    this.currentUser = null;
    this.currentRole = 'ADMIN'; // 'ADMIN' | 'AUTHORITY' | 'CHECKPOST'

    this.init();
  }

  async init() {
    this.initAudioContext();
    this.initSocket();
    this.setupSidebarNavigation();
    this.setupTriageTabs();
    this.initAuthenticationFlow();
  }

  /* ========================================================================
     AUTHENTICATION & SESSION MANAGEMENT
     ======================================================================== */
  initAuthenticationFlow() {
    const path = window.location.pathname.toLowerCase();
    let preferredRole = 'ADMIN';
    if (path.includes('checkpost')) {
      preferredRole = 'CHECKPOST';
    } else if (path.includes('authority') || path.includes('police')) {
      preferredRole = 'AUTHORITY';
    } else if (path.includes('admin')) {
      preferredRole = 'ADMIN';
    }

    const saved = localStorage.getItem('raksha_auth_session');
    if (saved) {
      try {
        const session = JSON.parse(saved);
        if (session.user && session.role) {
          // If the user deliberately navigated to a specific path like /checkpost or /admin,
          // match session or prompt role switch if mismatched
          if (preferredRole && session.role !== preferredRole && path !== '/') {
            this.showLoginModal(preferredRole);
            return;
          }
          this.currentUser = session.user;
          this.currentRole = session.role;
          this.hideLoginModal();
          this.applyRoleView();
          this.fetchInitialData();
          return;
        }
      } catch {}
    }

    // No valid session -> display Role Authentication Modal
    this.showLoginModal(preferredRole);
  }

  selectLoginRoleTab(role) {
    this.loginActiveTab = role;
    const tabAdmin = document.getElementById('tabBtnAdmin');
    const tabAuth = document.getElementById('tabBtnAuthority');
    const tabCheck = document.getElementById('tabBtnCheckpost');
    const box = document.getElementById('roleCredentialBox');
    const userLabel = document.getElementById('loginUsernameLabel');
    const userInput = document.getElementById('loginUsernameInput');
    const passInput = document.getElementById('loginPasswordInput');

    if (tabAdmin) tabAdmin.classList.toggle('active', role === 'ADMIN');
    if (tabAuth) tabAuth.classList.toggle('active', role === 'AUTHORITY');
    if (tabCheck) tabCheck.classList.toggle('active', role === 'CHECKPOST');

    if (role === 'ADMIN') {
      if (userLabel) userLabel.textContent = 'Admin Email Address';
      if (userInput) userInput.value = 'admin@rakshasetu.com';
      if (passInput) passInput.value = 'admin@rakshasetu.com';
      if (box) {
        box.innerHTML = `
          <div style="font-size: 13px; font-weight: 900; color: #E76F51; margin-bottom: 4px;">
            🛡️ SYSTEM ADMINISTRATOR (ALL INDIA)
          </div>
          <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px; line-height: 16px;">
            National disaster oversight: onboard regional authorities, manage all checkpost stations, monitor nationwide SOS incidents, and inspect immutable audit ledger.
          </div>
          <div style="font-size: 10.5px; font-weight: 800; color: var(--text-muted); letter-spacing: 0.5px; margin-bottom: 6px;">
            VERIFIED DEMO CREDENTIALS:
          </div>
          <div class="quick-role-item">
            <div>
              <div style="font-size: 11.5px; font-weight: 800; color: var(--text-main);">National Central Safety Admin</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Email: <code>admin@rakshasetu.com</code> &bull; Pass: <code>admin@rakshasetu.com</code>
              </div>
            </div>
            <button type="button" class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.fillAndLogin('admin@rakshasetu.com', 'admin@rakshasetu.com')">
              ⚡ 1-Click Login
            </button>
          </div>
        `;
      }
    } else if (role === 'AUTHORITY') {
      if (userLabel) userLabel.textContent = 'Regional Authority Official Email';
      if (userInput) userInput.value = 'kullu.command@rakshasetu.com';
      if (passInput) passInput.value = 'Password@123';
      if (box) {
        box.innerHTML = `
          <div style="font-size: 13px; font-weight: 900; color: #3368A0; margin-bottom: 4px;">
            🏢 REGIONAL MOUNTAIN COMMAND (SDMA / POLICE)
          </div>
          <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px; line-height: 16px;">
            Sector operations: triage incoming SOS distress tickets, assign quick-response rescue teams, draw hazard geofences, and review tourist medical registries.
          </div>
          <div style="font-size: 10.5px; font-weight: 800; color: var(--text-muted); letter-spacing: 0.5px; margin-bottom: 6px;">
            VERIFIED REGIONAL DEMO ACCOUNTS:
          </div>
          <div class="quick-role-item">
            <div>
              <div style="font-size: 11.5px; font-weight: 800; color: var(--text-main);">Himachal Mountain Command (Kullu/Manali)</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Email: <code>kullu.command@rakshasetu.com</code> &bull; Pass: <code>Password@123</code>
              </div>
            </div>
            <button type="button" class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.fillAndLogin('kullu.command@rakshasetu.com', 'Password@123')">
              ⚡ 1-Click Login
            </button>
          </div>
          <div class="quick-role-item">
            <div>
              <div style="font-size: 11.5px; font-weight: 800; color: var(--text-main);">Kedarnath High-Altitude Command</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Email: <code>kedarnath.command@rakshasetu.com</code> &bull; Pass: <code>Password@123</code>
              </div>
            </div>
            <button type="button" class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.fillAndLogin('kedarnath.command@rakshasetu.com', 'Password@123')">
              ⚡ 1-Click Login
            </button>
          </div>
        `;
      }
    } else if (role === 'CHECKPOST') {
      if (userLabel) userLabel.textContent = 'Checkpost Station Login ID';
      if (userInput) userInput.value = 'cp_rohtang_south';
      if (passInput) passInput.value = 'Password@123';
      if (box) {
        box.innerHTML = `
          <div style="font-size: 13px; font-weight: 900; color: #16A34A; margin-bottom: 4px;">
            🚧 TRAILHEAD CHECKPOST STATION
          </div>
          <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px; line-height: 16px;">
            Gatekeeper operations: camera-based QR pass scanning, tourist entry/exit timestamp logging, and live trailhead headcount telemetry.
          </div>
          <div style="font-size: 10.5px; font-weight: 800; color: var(--text-muted); letter-spacing: 0.5px; margin-bottom: 6px;">
            VERIFIED CHECKPOST DEMO STATIONS:
          </div>
          <div class="quick-role-item">
            <div>
              <div style="font-size: 11.5px; font-weight: 800; color: var(--text-main);">Rohtang Pass South Gate Checkpost</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Station ID: <code>cp_rohtang_south</code> &bull; Pass: <code>Password@123</code>
              </div>
            </div>
            <button type="button" class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.fillAndLogin('cp_rohtang_south', 'Password@123')">
              ⚡ 1-Click Login
            </button>
          </div>
          <div class="quick-role-item">
            <div>
              <div style="font-size: 11.5px; font-weight: 800; color: var(--text-main);">Solang Valley Basecamp Station</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Station ID: <code>cp_solang_basecamp</code> &bull; Pass: <code>Password@123</code>
              </div>
            </div>
            <button type="button" class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.fillAndLogin('cp_solang_basecamp', 'Password@123')">
              ⚡ 1-Click Login
            </button>
          </div>
        `;
      }
    }
  }

  showLoginModal(defaultRole = 'ADMIN') {
    const modal = document.getElementById('loginModal');
    if (modal) modal.style.display = 'flex';
    this.selectLoginRoleTab(defaultRole);
  }

  hideLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.style.display = 'none';
  }

  fillAndLogin(email, password) {
    document.getElementById('loginUsernameInput').value = email;
    document.getElementById('loginPasswordInput').value = password;
    this.handleLoginSubmit({ preventDefault: () => {} });
  }

  logout() {
    localStorage.removeItem('raksha_auth_session');
    this.currentUser = null;
    this.currentRole = null;
    let preferredRole = 'ADMIN';
    const path = window.location.pathname.toLowerCase();
    if (path.includes('checkpost')) preferredRole = 'CHECKPOST';
    else if (path.includes('authority') || path.includes('police')) preferredRole = 'AUTHORITY';
    this.showLoginModal(preferredRole);
  }

  applyRoleView() {
    if (!this.currentUser) return;
    const roleBadge = document.getElementById('sidebarRoleBadge');
    const userLabel = document.getElementById('activeUserLabel');
    const subTitle = document.getElementById('sidebarSubTitle');
    const menuNav = document.getElementById('sidebarMenuNav');

    if (!roleBadge || !menuNav) return;

    userLabel.textContent = this.currentUser.name || this.currentUser.email || this.currentUser.id;

    if (this.currentRole === 'ADMIN') {
      roleBadge.textContent = 'SYSTEM ADMIN (ALL INDIA)';
      roleBadge.className = 'sidebar-role-badge role-admin';
      subTitle.textContent = 'National Safety Command';

      menuNav.innerHTML = `
        <button class="sidebar-nav-btn active" data-view="view-admin-authorities" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
          <span>Regional Authorities</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-checkposts-mgmt" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z"/></svg>
          <span>Checkpost Stations</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-triage" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
          <span>National SOS Feed</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-map" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/></svg>
          <span>Tactical Map & Trails</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-audit" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM9 4h2v5l-1-.75L9 9V4zm9 16H6V4h1v9l3-2.25L13 13V4h5v16z"/></svg>
          <span>Immutable Audit Ledger</span>
        </button>
      `;
      this.switchActiveView('view-admin-authorities');
    } else if (this.currentRole === 'AUTHORITY') {
      roleBadge.textContent = 'REGIONAL AUTHORITY';
      roleBadge.className = 'sidebar-role-badge role-authority';
      subTitle.textContent = this.currentUser.area || this.currentUser.name || 'Regional Command';

      menuNav.innerHTML = `
        <button class="sidebar-nav-btn active" data-view="view-triage" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
          <span>Incident Triage</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-map" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/></svg>
          <span>Tactical Map & Trails</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-checkposts-mgmt" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z"/></svg>
          <span>Checkpost Stations</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-hazards" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
          <span>Hazard Polygons</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-tourists" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
          <span>Tourist Registry</span>
        </button>
      `;
      this.switchActiveView('view-triage');
    } else if (this.currentRole === 'CHECKPOST') {
      roleBadge.textContent = 'CHECKPOST STATION';
      roleBadge.className = 'sidebar-role-badge role-checkpost';
      subTitle.textContent = this.currentUser.name || 'Station Console';

      menuNav.innerHTML = `
        <button class="sidebar-nav-btn active" data-view="view-checkpost-station" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z"/></svg>
          <span>QR Scanner & Headcount</span>
        </button>
        <button class="sidebar-nav-btn" data-view="view-map" type="button">
          <svg class="icon-svg" viewBox="0 0 24 24"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/></svg>
          <span>Tactical Map</span>
        </button>
      `;
      this.switchActiveView('view-checkpost-station');
    }

    this.setupSidebarNavigation();
  }

  async handleLoginSubmit(event) {
    if (event && event.preventDefault) event.preventDefault();
    const email = document.getElementById('loginUsernameInput').value.trim();
    const password = document.getElementById('loginPasswordInput').value.trim();

    try {
      const res = await fetch('/api/v1/authorities/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        this.currentUser = data.user;
        this.currentRole = data.role;
        localStorage.setItem('raksha_auth_session', JSON.stringify({ user: data.user, role: data.role }));
        this.hideLoginModal();
        this.applyRoleView();
        await this.fetchInitialData();
      } else {
        alert(data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      alert('Login error: ' + err.message);
    }
  }

  /* ========================================================================
     NAVIGATION & VIEW SWITCHING
     ======================================================================== */
  setupSidebarNavigation() {
    const navButtons = document.querySelectorAll('.sidebar-nav-btn');
    navButtons.forEach((btn) => {
      btn.onclick = () => {
        const viewId = btn.getAttribute('data-view');
        this.switchActiveView(viewId);
      };
    });
  }

  switchActiveView(viewId) {
    const navButtons = document.querySelectorAll('.sidebar-nav-btn');
    const titleHeader = document.getElementById('viewHeaderTitle');

    const titleMap = {
      'view-admin-authorities': 'National Safety Command // Regional Authorities Registry',
      'view-triage': 'Incident Triage & Rapid Response Dispatch Grid',
      'view-map': 'Tactical GIS Map // 10-Point GPS Breadcrumbs Tracking',
      'view-checkposts-mgmt': 'Regional Checkposts & Trailhead Stations Registry',
      'view-hazards': 'Restricted Hazard Geofence Corridors (Ray-Casting PIP)',
      'view-tourists': 'Tourist Identity, Digital Passports & Medical Registry',
      'view-checkpost-station': 'Trailhead Checkpost Station // Scanner & Live Headcount',
      'view-audit': 'Immutable Cryptographic Incident Audit Ledger'
    };

    navButtons.forEach((b) => {
      if (b.getAttribute('data-view') === viewId) b.classList.add('active');
      else b.classList.remove('active');
    });

    document.querySelectorAll('.authority-view').forEach((v) => (v.style.display = 'none'));
    const target = document.getElementById(viewId);
    if (target) target.style.display = 'block';

    if (titleHeader && titleMap[viewId]) {
      titleHeader.textContent = titleMap[viewId];
    }

    if (viewId === 'view-map') {
      setTimeout(() => this.ensureMapInitialized(), 200);
    } else if (viewId === 'view-admin-authorities') {
      this.fetchAuthorities();
    } else if (viewId === 'view-checkposts-mgmt') {
      this.fetchCheckposts();
    } else if (viewId === 'view-hazards') {
      this.fetchHazards();
    } else if (viewId === 'view-tourists') {
      this.fetchTourists();
    } else if (viewId === 'view-checkpost-station') {
      this.fetchHeadcount();
      this.fetchCheckpostLogs();
    } else if (viewId === 'view-audit') {
      this.fetchAuditLedger();
    }
  }

  /* ========================================================================
     DATA INITIALIZATION & SOCKET TELEMETRY
     ======================================================================== */
  async fetchInitialData() {
    await Promise.allSettled([
      this.fetchIncidents(),
      this.fetchHazards(),
      this.fetchAuthorities(),
      this.fetchCheckposts(),
      this.fetchHeadcount(),
      this.fetchCheckpostLogs(),
      this.fetchTourists()
    ]);
    this.renderIncidentFeed();
  }

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.audioContext = new AudioCtx();
    } catch {}
  }

  playAlarmSound() {
    if (!this.audioContext) return;
    try {
      if (this.audioContext.state === 'suspended') this.audioContext.resume();
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, this.audioContext.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, this.audioContext.currentTime + 0.35);
      gain.gain.setValueAtTime(0.35, this.audioContext.currentTime);
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      osc.start();
      osc.stop(this.audioContext.currentTime + 0.4);
    } catch {}
  }

  initSocket() {
    if (typeof io === 'undefined') return;
    try {
      this.socket = io();
      this.socket.on('connect', () => {
        const badge = document.getElementById('systemHealthBadge');
        if (badge) {
          badge.className = 'pill-badge nominal';
          badge.textContent = 'GATEWAY: ONLINE (WEBSOCKET LIVE)';
        }
      });

      this.socket.on('disconnect', () => {
        const badge = document.getElementById('systemHealthBadge');
        if (badge) {
          badge.className = 'pill-badge warning';
          badge.textContent = 'GATEWAY: RECONNECTING';
        }
      });

      this.socket.on('incident:new', (incident) => {
        this.playAlarmSound();
        this.incidents.unshift(incident);
        this.renderIncidentFeed();
        this.updateMapWithIncidents();
      });

      this.socket.on('incident:updated', (incident) => {
        const idx = this.incidents.findIndex((i) => i.id === incident.id);
        if (idx !== -1) this.incidents[idx] = incident;
        this.renderIncidentFeed();
        this.updateMapWithIncidents();
      });

      this.socket.on('tourist:location_update', (telemetry) => {
        this.updateTouristLiveOnMap(telemetry);
      });

      this.socket.on('checkpost:scanned', ({ log, headcount }) => {
        this.checkpostLogs.unshift(log);
        this.renderCheckpostLogsTable();
        this.updateHeadcountUI(headcount);
      });
    } catch (err) {
      console.warn('[Socket Connection Error]', err.message);
    }
  }

  /* ========================================================================
     TACTICAL GIS MAP & 10-POINT BREADCRUMBS TRAIL
     ======================================================================== */
  ensureMapInitialized() {
    if (this.map) {
      this.map.invalidateSize();
      return;
    }

    const container = document.getElementById('gisMapContainer');
    if (!container || typeof L === 'undefined') return;

    this.map = L.map('gisMapContainer', {
      center: [32.3700, 77.2450],
      zoom: 13,
      zoomControl: true
    });

    // High-Resolution Tactical Topographic & GIS Map (Esri World Topo Map - Free, Reliable, No 403 Blockage)
    this.topoLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri Topo &mdash; Esri, DeLorme, USGS, NPS',
        maxZoom: 19
      }
    );

    this.streetLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri Street Map',
        maxZoom: 19
      }
    );

    this.satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri Satellite',
        maxZoom: 19
      }
    );

    this.topoLayer.addTo(this.map);
    this.mapTileLayer = this.topoLayer;

    // Tactical Layer Control
    L.control.layers({
      "Tactical Topo": this.topoLayer,
      "Highways & Streets": this.streetLayer,
      "Satellite Imagery": this.satelliteLayer
    }, null, { position: 'topright' }).addTo(this.map);

    this.renderHazardPolygonsOnMap();
    this.renderCheckpostsOnMap();
    this.updateMapWithIncidents();
  }

  renderHazardPolygonsOnMap() {
    if (!this.map) return;
    this.polygonLayers.forEach((l) => this.map.removeLayer(l));
    this.polygonLayers = [];

    this.hazards.forEach((hazard) => {
      if (!hazard.coordinates || hazard.coordinates.length < 3) return;
      const poly = L.polygon(hazard.coordinates, {
        color: hazard.severity === 'CRITICAL' ? '#BD4444' : '#E76F51',
        fillColor: hazard.severity === 'CRITICAL' ? '#BD4444' : '#E76F51',
        fillOpacity: 0.22,
        weight: 2
      }).addTo(this.map);

      poly.bindPopup(`
        <div style="font-family: sans-serif; padding: 4px;">
          <div style="font-weight: 800; color: #BD4444; font-size: 13px;">${hazard.name}</div>
          <div style="font-size: 11px; margin-top: 2px;">Type: <strong>${hazard.hazardType}</strong></div>
          <div style="font-size: 11px;">Severity: <strong>${hazard.severity}</strong></div>
        </div>
      `);
      this.polygonLayers.push(poly);
    });
  }

  renderCheckpostsOnMap() {
    if (!this.map) return;
    this.checkposts.forEach((cp) => {
      if (!cp.latitude || !cp.longitude) return;
      const marker = L.circleMarker([cp.latitude, cp.longitude], {
        radius: 8,
        color: '#3368A0',
        fillColor: '#3368A0',
        fillOpacity: 0.9,
        weight: 2
      }).addTo(this.map);

      marker.bindPopup(`
        <div style="font-family: sans-serif; padding: 4px;">
          <div style="font-weight: 900; color: #3368A0; font-size: 13px;">${cp.name}</div>
          <div style="font-size: 11px; margin-top: 3px;">Station ID: <code>${cp.id}</code></div>
          <div style="font-size: 11px;">Contact: ${cp.contactPhone}</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">${cp.notes || ''}</div>
        </div>
      `);
    });
  }

  updateMapWithIncidents() {
    if (!this.map) return;
    Object.values(this.incidentMarkers).forEach((m) => this.map.removeLayer(m));
    this.incidentMarkers = {};

    this.incidents.forEach((inc) => {
      if (!inc.latitude || !inc.longitude || inc.status === 'RESOLVED') return;

      const marker = L.circleMarker([inc.latitude, inc.longitude], {
        radius: 12,
        color: '#BD4444',
        fillColor: '#BD4444',
        fillOpacity: 0.85,
        weight: 3
      }).addTo(this.map);

      marker.bindPopup(`
        <div style="font-family: sans-serif; padding: 4px; min-width: 180px;">
          <div style="font-weight: 900; color: #BD4444; font-size: 13px;">SOS INCIDENT: ${inc.id}</div>
          <div style="font-size: 11.5px; margin-top: 3px;">Victim: <strong>${inc.victim?.fullName || 'Tourist'}</strong></div>
          <div style="font-size: 11px;">Trigger: ${inc.triggerType}</div>
          <div style="font-size: 11px;">Status: <strong>${inc.status}</strong></div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">Note: ${inc.description || 'Distress signal'}</div>
        </div>
      `);

      this.incidentMarkers[inc.id] = marker;
    });
  }

  /**
   * Renders tourist's live position AND their last 10 distinct GPS breadcrumbs path!
   */
  updateTouristLiveOnMap(telemetry) {
    if (!this.map || !telemetry.latitude || !telemetry.longitude) return;
    const did = telemetry.did || 'tourist-node';

    // Remove previous marker & polyline for this tourist
    if (this.touristMarkers[did]) this.map.removeLayer(this.touristMarkers[did]);
    if (this.touristBreadcrumbPolylines[did]) this.map.removeLayer(this.touristBreadcrumbPolylines[did]);

    // Draw last 10 distinct GPS breadcrumbs polyline
    if (telemetry.breadcrumbs && Array.isArray(telemetry.breadcrumbs) && telemetry.breadcrumbs.length > 1) {
      const latLngs = telemetry.breadcrumbs.map((b) => [b.latitude, b.longitude]);
      const polyline = L.polyline(latLngs, {
        color: '#16A34A',
        weight: 3,
        dashArray: '4, 6',
        opacity: 0.75
      }).addTo(this.map);
      this.touristBreadcrumbPolylines[did] = polyline;
    }

    // Active Head Marker
    const headMarker = L.circleMarker([telemetry.latitude, telemetry.longitude], {
      radius: 9,
      color: '#16A34A',
      fillColor: '#16A34A',
      fillOpacity: 0.95,
      weight: 2
    }).addTo(this.map);

    headMarker.bindPopup(`
      <div style="font-family: sans-serif; padding: 4px;">
        <div style="font-weight: 900; color: #16A34A; font-size: 13px;">${telemetry.fullName || 'Live Tourist Node'}</div>
        <div style="font-size: 11px; margin-top: 2px;">Battery: <strong>${telemetry.batteryLevel || telemetry.battery || 85}%</strong></div>
        <div style="font-size: 10.5px; font-family: monospace; margin-top: 2px;">
          GPS: ${telemetry.latitude.toFixed(5)}° N, ${telemetry.longitude.toFixed(5)}° E
        </div>
        <div style="font-size: 10px; color: #64748B; margin-top: 2px;">
          Breadcrumbs Logged: ${telemetry.breadcrumbs ? telemetry.breadcrumbs.length : 1} / 10 distinct
        </div>
      </div>
    `);

    this.touristMarkers[did] = headMarker;
  }

  /* ========================================================================
     INCIDENT FEED & TRIAGE
     ======================================================================== */
  setupTriageTabs() {
    const tabs = document.querySelectorAll('.triage-tab-btn');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => {
          t.classList.remove('active');
          t.style.background = '#FFFFFF';
          t.style.color = 'var(--color-primary)';
        });
        tab.classList.add('active');
        tab.style.background = 'var(--color-primary)';
        tab.style.color = '#FFFFFF';
        this.triageFilter = tab.getAttribute('data-filter') || 'NEW';
        this.renderIncidentFeed();
      });
    });
  }

  async fetchIncidents() {
    try {
      const res = await fetch('/api/v1/incidents');
      if (res.ok) {
        const data = await res.json();
        this.incidents = data.incidents || [];
        this.renderIncidentFeed();
      }
    } catch (err) {
      console.warn('Failed to fetch incidents:', err.message);
    }
  }

  renderIncidentFeed() {
    const feedContainer = document.getElementById('incidentFeedContainer');
    const incidentCountBadge = document.getElementById('activeIncidentCount');
    const countNewEl = document.getElementById('countTriageNew');
    const countProcEl = document.getElementById('countTriageProcess');
    const countResEl = document.getElementById('countTriageResolved');

    if (!feedContainer) return;

    const newList = this.incidents.filter(
      (i) => i.status === 'DISPATCH_PENDING' || (!i.status && i.status !== 'RESOLVED' && i.status !== 'EN_ROUTE' && i.status !== 'DISPATCHED')
    );
    const processList = this.incidents.filter(
      (i) => i.status === 'DISPATCHED' || i.status === 'IN_PROGRESS' || i.status === 'EN_ROUTE'
    );
    const resolvedList = this.incidents.filter((i) => i.status === 'RESOLVED');

    if (countNewEl) countNewEl.textContent = newList.length;
    if (countProcEl) countProcEl.textContent = processList.length;
    if (countResEl) countResEl.textContent = resolvedList.length;

    const activeList = this.incidents.filter((i) => i.status !== 'RESOLVED');
    if (incidentCountBadge) {
      incidentCountBadge.textContent = activeList.length + ' ACTIVE';
    }

    let displayed = newList;
    let emptyMessage = 'NO PENDING INCIDENTS // ALL MONITORED SECTORS NOMINAL';
    if (this.triageFilter === 'IN_PROGRESS') {
      displayed = processList;
      emptyMessage = 'NO RESCUE UNITS CURRENTLY EN ROUTE';
    } else if (this.triageFilter === 'RESOLVED') {
      displayed = resolvedList;
      emptyMessage = 'NO ARCHIVED RESOLVED INCIDENTS';
    }

    if (displayed.length === 0) {
      feedContainer.innerHTML = `
        <div style="padding: 30px; text-align: center; color: var(--text-muted); font-size: 13px; background: #FFFFFF; border-radius: 12px; border: 1px dashed var(--border-card);">
          ${emptyMessage}
        </div>
      `;
      return;
    }

    feedContainer.innerHTML = displayed
      .map((inc) => {
        const victim = inc.victim || {};
        return `
        <div class="clean-card" style="border-left: 4px solid ${inc.status === 'RESOLVED' ? '#16A34A' : '#BD4444'};">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <div>
              <div style="font-size: 15px; font-weight: 900; color: var(--color-primary); font-family: var(--font-mono);">
                ${inc.id} • ${inc.triggerType || 'EMERGENCY SOS'}
              </div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                Timestamp: ${new Date(inc.createdAt).toLocaleString()} • Battery: ${inc.batteryLevel || 80}%
              </div>
            </div>
            <div>
              <span class="pill-badge ${inc.status === 'RESOLVED' ? 'nominal' : 'danger'}">
                ${inc.status || 'PENDING DISPATCH'}
              </span>
            </div>
          </div>

          <!-- Description if provided by user -->
          ${inc.description ? `
            <div style="background-color: #F8F6F0; border-radius: 8px; padding: 10px; margin-bottom: 12px; border: 1px solid var(--border-card);">
              <div style="font-size: 9px; font-weight: 800; color: var(--text-muted); letter-spacing: 0.5px;">TOURIST SITUATION REPORT:</div>
              <div style="font-size: 12.5px; font-weight: 700; color: var(--text-main); margin-top: 2px;">${inc.description}</div>
            </div>
          ` : ''}

          <div style="display: flex; gap: 16px; margin-bottom: 14px; flex-wrap: wrap; font-size: 12px;">
            <div>Victim: <strong>${victim.fullName || 'Tourist'}</strong> (${victim.bloodGroup || 'O+'})</div>
            <div>Emergency Contact: <strong class="font-mono">${victim.emergencyPhone || '+91 98765 43210'}</strong></div>
            <div>GPS: <code class="font-mono">${inc.latitude ? inc.latitude.toFixed(4) : '32.3715'}° N, ${inc.longitude ? inc.longitude.toFixed(4) : '77.2450'}° E</code></div>
            <div>Guide: <strong>${victim.guideName || 'None Assigned'}</strong></div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-card); padding-top: 10px; flex-wrap: wrap; gap: 8px;">
            <div style="font-size: 11px; color: var(--text-muted);">
              Assigned: <strong>${inc.assignedUnit || 'None'}</strong>
            </div>

            <div style="display: flex; gap: 8px;">
              ${inc.status !== 'RESOLVED' ? `
                <button class="btn-modern btn-modern-primary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.dispatchUnit('${inc.id}', 'UNIT-P1')">
                  DISPATCH POLICE 04
                </button>
                <button class="btn-modern btn-modern-secondary" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.dispatchUnit('${inc.id}', 'UNIT-M1')">
                  DISPATCH EMS AMBULANCE
                </button>
                <button class="btn-modern btn-modern-nominal" style="padding: 6px 12px; font-size: 11px;" onclick="window.app.resolveIncident('${inc.id}')">
                  MARK RESOLVED
                </button>
              ` : `
                <span style="font-size: 11px; color: #16A34A; font-weight: 800;">ARCHIVED CASE CLOSED</span>
              `}
            </div>
          </div>
        </div>
      `;
      })
      .join('');
  }

  async dispatchUnit(incidentId, unitId) {
    try {
      const res = await fetch(`/api/v1/incidents/${incidentId}/dispatch`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unitId })
      });
      if (res.ok) {
        await this.fetchIncidents();
        alert(`Responder Unit ${unitId} dispatched to incident ${incidentId}.`);
      }
    } catch (err) {
      alert('Dispatch failed: ' + err.message);
    }
  }

  async resolveIncident(incidentId) {
    try {
      const res = await fetch(`/api/v1/incidents/${incidentId}/resolve`, {
        method: 'PATCH'
      });
      if (res.ok) {
        await this.fetchIncidents();
        alert(`Incident ${incidentId} marked as resolved and safely closed.`);
      }
    } catch (err) {
      alert('Resolution failed: ' + err.message);
    }
  }

  /* ========================================================================
     ROLE 1 (ADMIN): REGIONAL AUTHORITIES MANAGEMENT
     ======================================================================== */
  toggleOnboardAuthorityModal(show) {
    const modal = document.getElementById('modalOnboardAuthority');
    if (modal) modal.style.display = show ? 'flex' : 'none';
  }

  async fetchAuthorities() {
    try {
      const res = await fetch('/api/v1/authorities');
      if (res.ok) {
        const data = await res.json();
        this.authorities = data.authorities || [];
        this.renderAuthoritiesTable();
      }
    } catch (err) {
      console.warn('Failed to fetch authorities:', err.message);
    }
  }

  renderAuthoritiesTable() {
    const tbody = document.getElementById('adminAuthoritiesTableBody');
    if (!tbody) return;

    if (this.authorities.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding: 16px; text-align: center; color: var(--text-muted);">No regional authorities registered yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.authorities
      .map((a) => {
        return `
        <tr style="border-bottom: 1px solid var(--border-card);">
          <td style="padding: 10px;">
            <strong>${a.name}</strong>
            <div style="font-size: 10px; font-family: var(--font-mono); color: var(--text-muted);">${a.id}</div>
          </td>
          <td style="padding: 10px;">${a.state} • ${a.area}</td>
          <td style="padding: 10px;" class="font-mono">${a.latitude.toFixed(4)}°, ${a.longitude.toFixed(4)}°</td>
          <td style="padding: 10px;">${a.pincode} (${a.country})</td>
          <td style="padding: 10px;"><code>${a.email}</code></td>
          <td style="padding: 10px;"><span class="pill-badge primary">${a.checkpostsCount || 0} Checkposts</span></td>
          <td style="padding: 10px;">
            <button class="btn-modern btn-modern-danger" style="padding: 4px 8px; font-size: 11px;" onclick="window.app.deleteAuthority('${a.id}')">
              Remove
            </button>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  async handleCreateAuthority(event) {
    event.preventDefault();
    const state = document.getElementById('newAuthState').value.trim();
    const area = document.getElementById('newAuthArea').value.trim();
    const name = document.getElementById('newAuthName').value.trim();
    const latitude = document.getElementById('newAuthLat').value.trim();
    const longitude = document.getElementById('newAuthLon').value.trim();
    const pincode = document.getElementById('newAuthPincode').value.trim();
    const country = document.getElementById('newAuthCountry').value.trim();

    try {
      const res = await fetch('/api/v1/authorities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, area, name, latitude, longitude, pincode, country })
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        this.toggleOnboardAuthorityModal(false);
        await this.fetchAuthorities();
        alert(`Authority onboarded successfully!\nLogin Email: ${data.authority.email}\nInitial Password: ${data.authority.password}`);
      } else {
        alert(data.error || 'Failed to create authority.');
      }
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  }

  async deleteAuthority(id) {
    if (!confirm('Are you sure you want to remove this Regional Authority and its registered checkposts?')) return;
    try {
      const res = await fetch(`/api/v1/authorities/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await this.fetchAuthorities();
        alert('Regional Authority removed.');
      }
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  }

  /* ========================================================================
     ROLE 2 (AUTHORITY): CHECKPOSTS MANAGEMENT
     ======================================================================== */
  toggleAddCheckpostModal(show) {
    const modal = document.getElementById('modalAddCheckpost');
    if (modal) modal.style.display = show ? 'flex' : 'none';
  }

  async fetchCheckposts() {
    try {
      const url = this.currentRole === 'AUTHORITY' && this.currentUser?.id
        ? `/api/v1/checkposts?authorityId=${this.currentUser.id}`
        : '/api/v1/checkposts';

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        this.checkposts = data.checkposts || [];
        this.renderCheckpostsTable();
        this.renderCheckpostsOnMap();
      }
    } catch (err) {
      console.warn('Failed to fetch checkposts:', err.message);
    }
  }

  renderCheckpostsTable() {
    const tbody = document.getElementById('authorityCheckpostsTableBody');
    if (!tbody) return;

    if (this.checkposts.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding: 16px; text-align: center; color: var(--text-muted);">No checkposts added under this command yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.checkposts
      .map((cp) => {
        return `
        <tr style="border-bottom: 1px solid var(--border-card);">
          <td style="padding: 10px;">
            <strong>${cp.name}</strong>
            <div style="font-size: 10px; font-family: var(--font-mono); color: var(--text-muted);">${cp.id}</div>
          </td>
          <td style="padding: 10px;" class="font-mono">${cp.latitude.toFixed(4)}° N, ${cp.longitude.toFixed(4)}° E</td>
          <td style="padding: 10px;"><code>${cp.loginId}</code></td>
          <td style="padding: 10px;" class="font-mono">${cp.contactPhone}</td>
          <td style="padding: 10px;">${cp.notes || '-'}</td>
          <td style="padding: 10px;">
            <button class="btn-modern btn-modern-danger" style="padding: 4px 8px; font-size: 11px;" onclick="window.app.deleteCheckpost('${cp.id}')">
              Delete
            </button>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  async handleCreateCheckpost(event) {
    event.preventDefault();
    const name = document.getElementById('newCpName').value.trim();
    const latitude = document.getElementById('newCpLat').value.trim();
    const longitude = document.getElementById('newCpLon').value.trim();
    const contactPhone = document.getElementById('newCpPhone').value.trim();
    const notes = document.getElementById('newCpNotes').value.trim();

    try {
      const res = await fetch('/api/v1/checkposts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          authorityId: this.currentUser?.id || 'AUTH-HP-01',
          latitude,
          longitude,
          contactPhone,
          notes
        })
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        this.toggleAddCheckpostModal(false);
        await this.fetchCheckposts();
        alert(`Checkpost Station created!\nLogin ID: ${data.checkpost.loginId}\nPassword: ${data.checkpost.password}`);
      } else {
        alert(data.error || 'Failed to create checkpost.');
      }
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  }

  async deleteCheckpost(id) {
    if (!confirm('Are you sure you want to remove this checkpost station?')) return;
    try {
      const res = await fetch(`/api/v1/checkposts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await this.fetchCheckposts();
        alert('Checkpost removed.');
      }
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  }

  /* ========================================================================
     ROLE 2 (AUTHORITY): HAZARD RESTRICTED POLYGONS CRUD
     ======================================================================== */
  toggleAddHazardModal(show) {
    const modal = document.getElementById('modalAddHazard');
    if (modal) modal.style.display = show ? 'flex' : 'none';
  }

  async fetchHazards() {
    try {
      const res = await fetch('/api/v1/hazards');
      if (res.ok) {
        const data = await res.json();
        this.hazards = data.hazards || [];
        this.renderHazardsList();
        this.renderHazardPolygonsOnMap();
      }
    } catch (err) {
      console.warn('Failed to fetch hazards:', err.message);
    }
  }

  renderHazardsList() {
    const tbody = document.getElementById('hazardsTableBody');
    if (!tbody) return;

    if (this.hazards.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding: 16px; text-align: center; color: var(--text-muted);">No restricted hazard polygons declared in this sector.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.hazards
      .map((h) => {
        const coordsCount = h.coordinates ? h.coordinates.length : 0;
        return `
        <tr style="border-bottom: 1px solid var(--border-card);">
          <td style="padding: 10px;" class="font-mono"><strong>${h.id}</strong></td>
          <td style="padding: 10px;">${h.name}</td>
          <td style="padding: 10px;"><span class="pill-badge primary">${h.hazardType}</span></td>
          <td style="padding: 10px;"><span class="pill-badge danger">${h.severity}</span></td>
          <td style="padding: 10px;">${coordsCount} Vertices Defined</td>
          <td style="padding: 10px;">
            <button class="btn-modern btn-modern-danger" style="padding: 4px 8px; font-size: 11px;" onclick="window.app.deleteHazard('${h.id}')">
              Delete
            </button>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  async handleCreateHazard(event) {
    event.preventDefault();
    const name = document.getElementById('newHzName').value.trim();
    const hazardType = document.getElementById('newHzType').value;
    const severity = document.getElementById('newHzSeverity').value;
    const rawCoords = document.getElementById('newHzCoords').value.trim();

    try {
      const coordinates = JSON.parse(rawCoords);
      if (!Array.isArray(coordinates) || coordinates.length < 3) {
        alert('Polygon requires at least 3 coordinates [[lat, lon], ...]');
        return;
      }

      const res = await fetch('/api/v1/hazards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, hazardType, severity, coordinates })
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        this.toggleAddHazardModal(false);
        await this.fetchHazards();
        alert('Hazard Polygon created and loaded into ray-casting watchdog.');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async deleteHazard(id) {
    if (!confirm('Are you sure you want to remove this restricted hazard polygon?')) return;
    try {
      const res = await fetch(`/api/v1/hazards/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await this.fetchHazards();
        alert('Hazard polygon deleted.');
      }
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  }

  /* ========================================================================
     ROLE 2 (AUTHORITY): TOURIST REGISTRY
     ======================================================================== */
  async fetchTourists() {
    try {
      const res = await fetch('/api/v1/tourists');
      if (res.ok) {
        const data = await res.json();
        this.tourists = data.tourists || [];
        this.renderTouristsTable();
      }
    } catch (err) {
      console.warn('Failed to fetch tourists:', err.message);
    }
  }

  renderTouristsTable() {
    const tbody = document.getElementById('touristTableBody');
    const countBadge = document.getElementById('registeredTouristCount');
    if (countBadge) countBadge.textContent = `${this.tourists.length} REGISTERED`;
    if (!tbody) return;

    if (this.tourists.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding: 16px; text-align: center; color: var(--text-muted);">No tourists registered yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.tourists
      .map((t) => {
        return `
        <tr style="border-bottom: 1px solid var(--border-card);">
          <td style="padding: 10px;">
            <strong>${t.fullName}</strong>
            <div style="font-size: 10px; font-family: var(--font-mono); color: var(--text-muted);">${t.did.substring(0, 16)}...</div>
          </td>
          <td style="padding: 10px;">${t.age} / ${t.gender}</td>
          <td style="padding: 10px;"><span class="pill-badge primary">${t.bloodGroup}</span></td>
          <td style="padding: 10px;" class="font-mono">${t.emergencyPhone1}</td>
          <td style="padding: 10px;">${t.guideName || 'None'} (${t.guidePhone || 'N/A'})</td>
          <td style="padding: 10px;"><span class="pill-badge nominal">${t.medicalStatus}</span></td>
          <td style="padding: 10px;">
            <button class="btn-modern btn-modern-danger" style="padding: 4px 8px; font-size: 11px;" onclick="window.app.deleteTourist('${t.did}')">
              De-register
            </button>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  async deleteTourist(did) {
    if (!confirm('De-register this tourist from the network?')) return;
    try {
      const res = await fetch(`/api/v1/tourists/${did}`, { method: 'DELETE' });
      if (res.ok) {
        this.tourists = this.tourists.filter((t) => t.did !== did);
        this.renderTouristsTable();
        alert('Tourist de-registered.');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  /* ========================================================================
     ROLE 3 (CHECKPOST): REAL WORKING CAMERA SCANNER & HEADCOUNT
     ======================================================================== */
  async startCameraScanner() {
    if (this.isCameraScanning) return;
    const readerEl = document.getElementById('interactiveQrReader');
    const startBtn = document.getElementById('btnStartCamera');
    const stopBtn = document.getElementById('btnStopCamera');

    if (typeof Html5Qrcode === 'undefined') {
      alert('HTML5 QR scanner library is loading. Please try again in a second.');
      return;
    }

    try {
      this.html5QrCode = new Html5Qrcode('interactiveQrReader');
      await this.html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          this.processScannedPayload(decodedText);
          this.stopCameraScanner();
        },
        () => {} // Silent on individual frame decode misses
      );

      this.isCameraScanning = true;
      if (startBtn) startBtn.style.display = 'none';
      if (stopBtn) stopBtn.style.display = 'inline-block';
    } catch (err) {
      console.warn('[Camera Scanner Error]:', err.message);
      alert('Camera access note: ' + err.message + '\nYou can also click "TEST SAMPLE TOURIST PASS" or paste the pass code below.');
    }
  }

  async stopCameraScanner() {
    if (this.html5QrCode && this.isCameraScanning) {
      try {
        await this.html5QrCode.stop();
        this.html5QrCode.clear();
      } catch {}
      this.isCameraScanning = false;
    }
    const startBtn = document.getElementById('btnStartCamera');
    const stopBtn = document.getElementById('btnStopCamera');
    const readerEl = document.getElementById('interactiveQrReader');
    if (startBtn) startBtn.style.display = 'inline-block';
    if (stopBtn) stopBtn.style.display = 'none';
    if (readerEl) {
      readerEl.innerHTML = `
        <div style="font-weight: 800; color: var(--color-primary); margin-bottom: 4px;">WEBCAM / OPTICAL SCANNER READY</div>
        <div>Click "OPEN CAMERA / WEBCAM" or use "TEST SAMPLE TOURIST PASS"</div>
      `;
    }
  }

  scanSampleTestPass() {
    const sample = JSON.stringify({
      v: 1,
      did: '8f9b2c1a4e6d3a8b',
      didFull: '8f9b2c1a4e6d3a8b7c5e2f1049a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0',
      name: 'Arjun Verma',
      bg: 'O+',
      em: '+91 98765 43210',
      guide: 'Sonam Norbu (+91 98220 01122)',
      med: 'VERIFIED',
      conditions: 'Acclimatized - Clear',
      ts: 1728560000000
    });
    this.processScannedPayload(sample);
  }

  handleManualScanSubmit(event) {
    event.preventDefault();
    const input = document.getElementById('scanQrPayloadInput');
    if (!input || !input.value.trim()) return;
    this.processScannedPayload(input.value.trim());
    input.value = '';
  }

  async processScannedPayload(rawPayload) {
    const actionSelect = document.getElementById('scanActionSelect');
    const action = actionSelect ? actionSelect.value : 'ENTRY';
    const displayEl = document.getElementById('scanResultDisplay');

    try {
      const res = await fetch('/api/v1/checkposts/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qrPayload: rawPayload,
          action,
          checkpostName: this.currentUser?.name || 'Rohtang Pass South Gate Station'
        })
      });

      const data = await res.json();
      if (data.status === 'SUCCESS') {
        this.updateHeadcountUI(data.headcount);
        this.checkpostLogs.unshift(data.log);
        this.renderCheckpostLogsTable();

        if (displayEl) {
          displayEl.innerHTML = `
            <div class="clean-card" style="border-left: 4px solid #16A34A; background-color: #F0FDF4; padding: 14px;">
              <div style="font-size: 14px; font-weight: 900; color: #16A34A;">
                ✓ VERIFIABLE TOURIST PASS CONFIRMED: ${data.log.action}
              </div>
              <div style="font-size: 13px; font-weight: 800; color: var(--text-main); margin-top: 4px;">
                ${data.log.touristName} (${data.log.bloodGroup})
              </div>
              <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 2px;">
                Medical Clearance: <strong>${data.log.medicalClearance}</strong> (${data.log.medicalConditions})
              </div>
              <div style="font-size: 11px; color: var(--text-muted);">
                Guide Contact: ${data.log.guidePhone} • Cryptographic Integrity: <strong>VALID</strong>
              </div>
            </div>
          `;
        }
      } else {
        if (displayEl) {
          displayEl.innerHTML = `<div class="pill-badge danger" style="padding: 10px; width: 100%;">Scan Verification Failed: ${data.error}</div>`;
        }
      }
    } catch (err) {
      if (displayEl) {
        displayEl.innerHTML = `<div class="pill-badge danger" style="padding: 10px; width: 100%;">Scanner Network Error: ${err.message}</div>`;
      }
    }
  }

  async fetchHeadcount() {
    try {
      const res = await fetch('/api/v1/checkposts/headcount');
      if (res.ok) {
        const data = await res.json();
        this.updateHeadcountUI(data.headcount);
      }
    } catch (err) {
      console.warn('Failed to fetch headcount:', err.message);
    }
  }

  updateHeadcountUI(headcount) {
    if (!headcount) return;
    const activeEl = document.getElementById('cpHeadcountActive');
    const entriesEl = document.getElementById('cpHeadcountEntries');
    const exitsEl = document.getElementById('cpHeadcountExits');
    if (activeEl) activeEl.textContent = headcount.currentlyOnTrail || 0;
    if (entriesEl) entriesEl.textContent = headcount.totalEntries || 0;
    if (exitsEl) exitsEl.textContent = headcount.totalExits || 0;
  }

  async fetchCheckpostLogs() {
    try {
      const res = await fetch('/api/v1/checkposts/logs');
      if (res.ok) {
        const data = await res.json();
        this.checkpostLogs = data.logs || [];
        this.renderCheckpostLogsTable();
      }
    } catch (err) {
      console.warn('Failed to fetch logs:', err.message);
    }
  }

  renderCheckpostLogsTable() {
    const tbody = document.getElementById('checkpostPassageTableBody');
    if (!tbody) return;

    if (this.checkpostLogs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding: 16px; text-align: center; color: var(--text-muted);">No checkpost passage records logged today.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.checkpostLogs
      .slice(0, 15)
      .map((l) => {
        return `
        <tr style="border-bottom: 1px solid var(--border-card);">
          <td style="padding: 10px;">${new Date(l.timestamp).toLocaleTimeString()}</td>
          <td style="padding: 10px;"><strong>${l.touristName}</strong></td>
          <td style="padding: 10px;">
            <span class="pill-badge ${l.action === 'ENTRY' ? 'primary' : 'nominal'}">${l.action}</span>
          </td>
          <td style="padding: 10px;"><span class="pill-badge primary">${l.bloodGroup}</span></td>
          <td style="padding: 10px;">${l.medicalClearance}</td>
          <td style="padding: 10px;" class="font-mono">${l.guidePhone}</td>
          <td style="padding: 10px;">
            <span style="color: #16A34A; font-weight: 800; font-size: 11px;">✓ VERIFIED</span>
          </td>
        </tr>
      `;
      })
      .join('');
  }

  /* ========================================================================
     IMMUTABLE AUDIT LEDGER
     ======================================================================== */
  async fetchAuditLedger() {
    try {
      const res = await fetch('/api/v1/audit');
      if (res.ok) {
        const data = await res.json();
        const container = document.getElementById('auditLedgerFullView');
        const badge = document.getElementById('auditChainStatusBadge');
        if (badge) {
          badge.textContent = data.isChainValid ? `INTEGRITY: 100% VALID (${data.blockCount} BLOCKS)` : 'INTEGRITY: COMPROMISED';
        }
        if (container && data.ledger) {
          container.innerHTML = data.ledger
            .slice(-15)
            .reverse()
            .map((block) => {
              return `
              <div style="background-color: #F8F6F0; border-radius: 8px; padding: 10px 14px; border: 1px solid var(--border-card); font-size: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <strong>BLOCK #${block.index} • ${block.actionType}</strong>
                  <span style="font-size: 10px; color: var(--text-muted);">${new Date(block.timestamp).toLocaleString()}</span>
                </div>
                <div style="font-family: var(--font-mono); font-size: 10px; color: var(--color-primary); word-break: break-all;">
                  HASH: ${block.hash}
                </div>
              </div>
            `;
            })
            .join('');
        }
      }
    } catch (err) {
      console.warn('Failed to fetch audit ledger:', err.message);
    }
  }
}

// Global initialization
window.addEventListener('DOMContentLoaded', () => {
  window.app = new AuthorityApp();
});
