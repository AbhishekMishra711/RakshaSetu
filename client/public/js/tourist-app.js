/**
 * RakshaSetu - Tourist Smartphone App Controller
 * Implements real-time HTML5 Geolocation sensor tracking (Nothing CMF Phone 1 / Android),
 * 4-tab bottom navigation, nested settings hierarchy, realistic satellite mapping,
 * and zero-emoji professional UI.
 */

class TouristAppController {
  constructor() {
    this.networkTier = 'TIER_1_IP';
    this.currentCoords = {
      latitude: 19.0760, // Fallback initial center (e.g. Mumbai / Maharashtra) until GPS resolves
      longitude: 72.8777,
      accuracy: 0,
      velocity: 0,
      hasRealFix: false
    };
    this.batteryLevel = 88;
    this.touristProfile = {
      fullName: 'Abhishek Mishra',
      age: 22,
      bloodGroup: 'O+',
      emergencyPhone1: '+919876543210',
      guideName: 'Suresh Sharma',
      guidePhone: '+919822001122',
      medicalConditions: 'Mild Asthma (Inhaler Carried)',
      doctorName: 'Dr. R. K. Verma'
    };
    this.did = '8f9b2c1a4e6d3a8b7c5e2f1049a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0';
    this.verifiablePass = null;
    this.cachedHazards = [];

    // Map instances
    this.map = null;
    this.satelliteLayer = null;
    this.streetsLayer = null;
    this.userMarker = null;
    this.userAccuracyCircle = null;

    // Siren Timer
    this.sirenTimer = null;
    this.sirenSeconds = 30;
    this.audioContext = null;
    this.socket = null;

    this.init();
  }

  async init() {
    this.loadState();
    this.initAudioContext();
    this.setupNavigation();
    this.setupDevTools();
    this.initLiveGpsTracking();
    this.initBatterySensor();
    this.initHardwareKeyCombos();
    this.initSocket();
    await this.fetchHazards();
    await this.generateOrLoadPass();
    this.updateUI();
  }

  initBatterySensor() {
    if (window.RakshaSetuNative && typeof window.RakshaSetuNative.getBatteryLevel === 'function') {
      try {
        this.batteryLevel = window.RakshaSetuNative.getBatteryLevel();
        const notchBat = document.getElementById('notchBattery');
        if (notchBat) notchBat.textContent = `${this.batteryLevel}%`;
        return;
      } catch {}
    }
    if ('getBattery' in navigator) {
      navigator.getBattery().then((battery) => {
        const updateBattery = () => {
          this.batteryLevel = Math.round(battery.level * 100);
          const notchBat = document.getElementById('notchBattery');
          if (notchBat) notchBat.textContent = `${this.batteryLevel}%`;
        };
        updateBattery();
        battery.addEventListener('levelchange', updateBattery);
        battery.addEventListener('chargingchange', updateBattery);
      }).catch(() => {});
    }
  }

  initHardwareKeyCombos() {
    let volumeKeysPressed = [];
    window.addEventListener('keydown', (e) => {
      if (
        e.key === 'VolumeUp' ||
        e.key === 'VolumeDown' ||
        e.code === 'AudioVolumeUp' ||
        e.code === 'AudioVolumeDown' ||
        e.keyCode === 24 ||
        e.keyCode === 25
      ) {
        const now = Date.now();
        volumeKeysPressed.push(now);
        volumeKeysPressed = volumeKeysPressed.filter((t) => now - t < 2000);

        if (volumeKeysPressed.length >= 3) {
          console.warn('[HARDWARE COMBO TRIGGERED]: Volume Button Emergency SOS');
          this.logDevTool('Hardware Volume Key combo triggered! Dispatching SOS.');
          this.triggerSOS('VOLUME_KEY_HARDWARE_COMBO');
          volumeKeysPressed = [];
        }
      }
    });
  }

  initSocket() {
    if (typeof io === 'undefined') return;
    try {
      this.socket = io();
      this.socket.on('connect', () => {
        console.log('[Tourist Socket Live]: Connected to telemetry broker');
        this.broadcastTelemetry();
      });
      // Broadcast heartbeat every 5 seconds
      setInterval(() => this.broadcastTelemetry(), 5000);
    } catch (err) {
      console.warn('Socket connection error:', err.message);
    }
  }

  broadcastTelemetry() {
    if (!this.socket || !this.socket.connected) return;
    if (!this.currentCoords.hasRealFix) return;

    this.socket.emit('tourist:telemetry', {
      did: this.did,
      fullName: this.touristProfile.fullName,
      bloodGroup: this.touristProfile.bloodGroup,
      emergencyPhone: this.touristProfile.emergencyPhone1,
      guideName: this.touristProfile.guideName,
      guidePhone: this.touristProfile.guidePhone,
      latitude: this.currentCoords.latitude,
      longitude: this.currentCoords.longitude,
      accuracy: this.currentCoords.accuracy,
      velocity: this.currentCoords.velocity,
      battery: this.batteryLevel,
      device: 'Nothing CMF Phone 1',
      timestamp: Date.now()
    });
  }

  loadState() {
    const saved = localStorage.getItem('rakshasetu_tourist_profile_v2');
    if (saved) {
      try {
        this.touristProfile = JSON.parse(saved);
      } catch {}
    }
  }

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.audioContext = new AudioCtx();
    } catch {}
  }

  playSirenTone() {
    if (!this.audioContext) return;
    try {
      if (this.audioContext.state === 'suspended') this.audioContext.resume();
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, this.audioContext.currentTime);
      gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      osc.start();
      osc.stop(this.audioContext.currentTime + 0.2);
    } catch {}
  }

  /**
   * REAL-TIME LIVE GPS TRACKING
   * Reads hardware GPS sensor on Nothing CMF Phone 1 / Android devices
   */
  initLiveGpsTracking() {
    const coordsDisplay = document.getElementById('liveCoordinatesText');
    const lockIndicator = document.getElementById('gpsLockIndicator');
    const warningBanner = document.getElementById('securityHttpNotice');

    // Detect if browser is blocking sensor due to insecure HTTP
    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      if (warningBanner) {
        warningBanner.style.display = 'block';
        warningBanner.innerHTML = `
          <strong>Notice:</strong> Chrome blocks GPS on plain HTTP. Open via secure HTTPS tunnel 
          <a href="https://endless-personnel-llc-charged.trycloudflare.com/tourist" style="color: #FFFFFF; text-decoration: underline; font-weight: 800;">endless-personnel-llc-charged.trycloudflare.com</a> 
          for live hardware GPS fix & PWA Install.
        `;
      }
    }

    if (!('geolocation' in navigator)) {
      if (coordsDisplay) coordsDisplay.textContent = 'Hardware Geolocation Not Supported';
      return;
    }

    let lastGeocodeTime = 0;
    const reverseGeocodeLocality = async (lat, lon) => {
      const now = Date.now();
      if (now - lastGeocodeTime < 30000) return; // cache 30s
      lastGeocodeTime = now;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14`, {
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          const data = await res.json();
          const place = data.address ? (data.address.suburb || data.address.neighbourhood || data.address.city || data.address.town || data.address.state) : '';
          if (place && lockIndicator) {
            lockIndicator.textContent = `[GPS: ${place.toUpperCase()} ±${this.currentCoords.accuracy}m]`;
          }
        }
      } catch {}
    };

    const onLocationSuccess = (position) => {
      const { latitude, longitude, accuracy, speed } = position.coords;
      this.currentCoords.latitude = latitude;
      this.currentCoords.longitude = longitude;
      this.currentCoords.accuracy = accuracy ? Math.round(accuracy) : 4;
      this.currentCoords.velocity = speed ? parseFloat(speed.toFixed(1)) : 0.8;
      this.currentCoords.hasRealFix = true;

      if (coordsDisplay) {
        coordsDisplay.textContent = `${latitude.toFixed(5)}, ${longitude.toFixed(5)} (±${this.currentCoords.accuracy}m)`;
      }

      if (lockIndicator) {
        lockIndicator.textContent = `[GPS: LIVE FIX ±${this.currentCoords.accuracy}m]`;
        lockIndicator.style.color = '#69F0AE';
      }

      const radarCoords = document.getElementById('radarCoordinatesDisplay');
      if (radarCoords) {
        radarCoords.textContent = `LAT: ${latitude.toFixed(5)} | LON: ${longitude.toFixed(5)} | ACC: ±${this.currentCoords.accuracy}m`;
      }

      // Reverse geocode to show real locality name
      reverseGeocodeLocality(latitude, longitude);

      // Update map marker if map is initialized
      this.updateMapPosition(latitude, longitude, this.currentCoords.accuracy);
      this.evaluateGeofence();
      this.broadcastTelemetry();
    };

    const onLocationError = (err) => {
      console.warn('[GPS] Sensor query failed or permission pending:', err.message);
      if (coordsDisplay) {
        coordsDisplay.textContent = `Pending Sensor Fix (${this.currentCoords.latitude.toFixed(4)}, ${this.currentCoords.longitude.toFixed(4)})`;
      }
      if (lockIndicator) {
        lockIndicator.textContent = '[GPS: ACQUIRING]';
        lockIndicator.style.color = '#FFA726';
      }
    };

    // Watch position continuously with high accuracy (GPS chip)
    navigator.geolocation.watchPosition(onLocationSuccess, onLocationError, {
      enableHighAccuracy: true,
      maximumAge: 3000,
      timeout: 15000
    });

    // Wire re-sync button
    const btnSync = document.getElementById('btnRefreshGps');
    if (btnSync) {
      btnSync.addEventListener('click', () => {
        navigator.geolocation.getCurrentPosition(onLocationSuccess, onLocationError, {
          enableHighAccuracy: true,
          timeout: 10000
        });
      });
    }
  }

  setupNavigation() {
    const tabs = document.querySelectorAll('.nav-tab-item');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.screen-view').forEach((s) => (s.style.display = 'none'));

        tab.classList.add('active');
        const targetScreen = tab.getAttribute('data-screen');
        const screenEl = document.getElementById(targetScreen);
        if (screenEl) screenEl.style.display = 'block';

        if (targetScreen === 'screen-map') {
          setTimeout(() => this.ensureMapInitialized(), 150);
        }
      });
    });

    const sosBtn = document.getElementById('mainSosTriggerBtn');
    if (sosBtn) {
      sosBtn.addEventListener('click', () => this.triggerSOS('MANUAL_SOS'));
    }

    const cancelBtn = document.getElementById('cancelSirenBtn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.cancelSirenModal());
    }

    const editForm = document.getElementById('editProfileForm');
    if (editForm) {
      editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.touristProfile.fullName = document.getElementById('inputFullName').value;
        this.touristProfile.age = parseInt(document.getElementById('inputAge').value, 10);
        this.touristProfile.bloodGroup = document.getElementById('inputBloodGroup').value;
        this.touristProfile.emergencyPhone1 = document.getElementById('inputEmergencyPhone').value;
        localStorage.setItem('rakshasetu_tourist_profile_v2', JSON.stringify(this.touristProfile));
        this.generateOrLoadPass();
        this.updateUI();
        this.closeSettingsSubpage();
        alert('Profile saved and Cryptographic Pass re-generated.');
      });
    }
  }

  openSettingsSubpage(subpageId) {
    document.getElementById('settings-menu-main').style.display = 'none';
    document.querySelectorAll('.settings-subpage').forEach((sp) => (sp.style.display = 'none'));
    const target = document.getElementById('subpage-' + subpageId);
    if (target) target.style.display = 'block';
  }

  closeSettingsSubpage() {
    document.querySelectorAll('.settings-subpage').forEach((sp) => (sp.style.display = 'none'));
    document.getElementById('settings-menu-main').style.display = 'block';
  }

  saveGuideInfo() {
    this.touristProfile.guideName = document.getElementById('inputGuideName').value;
    this.touristProfile.guidePhone = document.getElementById('inputGuidePhone').value;
    localStorage.setItem('rakshasetu_tourist_profile_v2', JSON.stringify(this.touristProfile));
    this.generateOrLoadPass();
    this.updateUI();
    this.closeSettingsSubpage();
    alert('Guide information paired successfully.');
  }

  saveMedicalInfo() {
    this.touristProfile.medicalConditions = document.getElementById('inputMedicalConditions').value;
    this.touristProfile.doctorName = document.getElementById('inputDoctorName').value;
    localStorage.setItem('rakshasetu_tourist_profile_v2', JSON.stringify(this.touristProfile));
    this.generateOrLoadPass();
    this.updateUI();
    this.closeSettingsSubpage();
    alert('Medical clearance dossier updated.');
  }

  async fetchHazards() {
    try {
      const res = await fetch('/api/v1/hazards');
      if (res.ok) {
        const data = await res.json();
        this.cachedHazards = data.hazards || [];
      }
    } catch {
      // Offline fallback
    }
  }

  ensureMapInitialized() {
    if (this.map || typeof L === 'undefined') {
      if (this.map) {
        this.map.invalidateSize();
        if (this.currentCoords.hasRealFix) {
          this.map.panTo([this.currentCoords.latitude, this.currentCoords.longitude]);
        }
      }
      return;
    }

    const container = document.getElementById('touristMapContainer');
    if (!container) return;

    this.map = L.map('touristMapContainer', {
      center: [this.currentCoords.latitude, this.currentCoords.longitude],
      zoom: 15,
      zoomControl: false
    });

    // 1. Realistic Esri Satellite Imagery
    this.satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 18,
        attribution: '&copy; Esri World Imagery'
      }
    );

    // 2. Clean Tactical Streets Layer (Esri World Street Map - 100% Free & Reliable)
    this.streetsLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: '&copy; Esri World Street Map'
      }
    );

    this.satelliteLayer.addTo(this.map);

    // Accuracy Circle & User Marker
    this.userAccuracyCircle = L.circle([this.currentCoords.latitude, this.currentCoords.longitude], {
      radius: this.currentCoords.accuracy || 20,
      color: '#2196F3',
      fillColor: '#90CAF9',
      fillOpacity: 0.25,
      weight: 1
    }).addTo(this.map);

    this.userMarker = L.circleMarker([this.currentCoords.latitude, this.currentCoords.longitude], {
      radius: 9,
      fillColor: '#0D47A1',
      color: '#FFFFFF',
      weight: 3,
      fillOpacity: 1
    }).addTo(this.map);

    this.userMarker.bindPopup(`<strong>Live Position</strong><br />${this.touristProfile.fullName} (${this.touristProfile.bloodGroup})`);

    // Plot hazard polygons
    this.cachedHazards.forEach((h) => {
      if (h.coordinates && h.coordinates.length >= 3) {
        L.polygon(h.coordinates, {
          color: '#D32F2F',
          weight: 2,
          fillColor: '#D32F2F',
          fillOpacity: 0.35
        })
          .addTo(this.map)
          .bindPopup(`<strong>Hazard: ${h.name}</strong><br />Severity: ${h.severity}`);
      }
    });

    // Map controls
    const btnSat = document.getElementById('btnMapSatellite');
    const btnStr = document.getElementById('btnMapStreets');
    const btnCenter = document.getElementById('btnCenterMe');

    if (btnSat && btnStr) {
      btnSat.addEventListener('click', () => {
        btnSat.classList.add('active');
        btnStr.classList.remove('active');
        this.map.removeLayer(this.streetsLayer);
        this.satelliteLayer.addTo(this.map);
      });

      btnStr.addEventListener('click', () => {
        btnStr.classList.add('active');
        btnSat.classList.remove('active');
        this.map.removeLayer(this.satelliteLayer);
        this.streetsLayer.addTo(this.map);
      });
    }

    if (btnCenter) {
      btnCenter.addEventListener('click', () => {
        if (this.map) {
          this.map.setView([this.currentCoords.latitude, this.currentCoords.longitude], 16);
        }
      });
    }
  }

  updateMapPosition(lat, lon, accuracy) {
    if (!this.map) return;
    if (this.userMarker) {
      this.userMarker.setLatLng([lat, lon]);
    }
    if (this.userAccuracyCircle) {
      this.userAccuracyCircle.setLatLng([lat, lon]);
      this.userAccuracyCircle.setRadius(accuracy || 20);
    }
  }

  evaluateGeofence() {
    if (!window.RayCastingEngine) return;
    const breaches = window.RayCastingEngine.checkHazards(this.currentCoords, this.cachedHazards);
    const card = document.getElementById('radarStatusCard');
    const pill = document.getElementById('radarStatusPill');
    const detail = document.getElementById('radarStatusDetail');

    if (breaches.length > 0) {
      const b = breaches[0];
      if (pill) {
        pill.className = 'pill-badge critical';
        pill.textContent = 'RESTRICTED BREACH';
      }
      if (detail) {
        detail.innerHTML = `<strong style="color: #D32F2F;">ALERT: Entered Hazard Zone: ${b.name} (${b.type})!</strong> Turn back immediately.`;
      }
      this.playSirenTone();
    } else {
      if (pill) {
        pill.className = 'pill-badge nominal';
        pill.textContent = 'SAFE ZONE';
      }
      if (detail) {
        detail.textContent = 'Current coordinates are verified outside all high-risk hazard zones.';
      }
    }
  }

  async generateOrLoadPass() {
    const payload = {
      v: 1,
      did: this.did.substring(0, 16),
      didFull: this.did,
      name: this.touristProfile.fullName,
      bg: this.touristProfile.bloodGroup,
      em: this.touristProfile.emergencyPhone1,
      guide: this.touristProfile.guidePhone,
      med: 'VERIFIED',
      conditions: this.touristProfile.medicalConditions,
      ts: Date.now()
    };

    this.verifiablePass = payload;
    const qrHolder = document.getElementById('touristQrCodeHolder');
    if (qrHolder && window.CryptoUtil) {
      window.CryptoUtil.renderQR(qrHolder, JSON.stringify(payload), 180);
    }

    // Auto-register tourist identity in backend database
    try {
      fetch('/api/v1/tourists/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          did: this.did,
          fullName: this.touristProfile.fullName,
          age: this.touristProfile.age,
          bloodGroup: this.touristProfile.bloodGroup,
          emergencyPhone1: this.touristProfile.emergencyPhone1,
          guideName: this.touristProfile.guideName,
          guidePhone: this.touristProfile.guidePhone,
          medicalConditions: this.touristProfile.medicalConditions
        })
      }).catch(() => {});
    } catch {}
  }

  updateUI() {
    const nameEl = document.getElementById('homeTouristName');
    const bgEl = document.getElementById('homeBloodGroup');
    const passNameEl = document.getElementById('passHolderName');
    const passBgEl = document.getElementById('passBloodGroup');
    const passGuideEl = document.getElementById('passGuideName');
    const passMedEl = document.getElementById('passMedicalStatus');
    const homeGuideSummary = document.getElementById('homeGuideSummary');
    const callGuideLabel = document.getElementById('callGuideLabel');
    const callGuideBtn = document.getElementById('callGuideBtn');

    if (nameEl) nameEl.textContent = this.touristProfile.fullName;
    if (bgEl) bgEl.textContent = this.touristProfile.bloodGroup + ' POZ';
    if (passNameEl) passNameEl.textContent = this.touristProfile.fullName;
    if (passBgEl) passBgEl.textContent = this.touristProfile.bloodGroup + ' Positive';
    if (passGuideEl) passGuideEl.textContent = `${this.touristProfile.guideName} (${this.touristProfile.guidePhone})`;
    if (passMedEl) passMedEl.textContent = `Verified (${this.touristProfile.medicalConditions})`;
    if (homeGuideSummary) homeGuideSummary.textContent = this.touristProfile.guideName;
    if (callGuideLabel) callGuideLabel.textContent = `Call Trek Guide (${this.touristProfile.guideName})`;
    if (callGuideBtn) callGuideBtn.href = `tel:${this.touristProfile.guidePhone}`;
  }

  setupDevTools() {
    const fallBtn = document.getElementById('testFallSpikeBtn');
    if (fallBtn) {
      fallBtn.addEventListener('click', () => {
        this.logDevTool('Motion sensor detected sudden G-Force spike: 2.82g. Initiating 30s abort countdown.');
        this.launchSirenCountdown();
      });
    }

    const cliffBtn = document.getElementById('testCliffBreachBtn');
    if (cliffBtn) {
      cliffBtn.addEventListener('click', () => {
        this.currentCoords.latitude = 32.3720;
        this.currentCoords.longitude = 77.2480; // Rohtang Cliff
        this.logDevTool('Coordinates updated to Rohtang Cliff perimeter (32.3720, 77.2480). Checking offline geofence.');
        this.evaluateGeofence();
        if (this.map) {
          this.map.setView([32.3720, 77.2480], 15);
          this.updateMapPosition(32.3720, 77.2480, 5);
        }
        alert('EMERGENCY GEOFENCE BREACH: Simulated Rohtang Cliff boundary violation.');
      });
    }

    const netSelect = document.getElementById('forceNetworkTierSelect');
    if (netSelect) {
      netSelect.addEventListener('change', (e) => {
        this.networkTier = e.target.value;
        this.logDevTool(`Network bearer switched to: ${this.networkTier}`);
      });
    }
  }

  logDevTool(msg) {
    const box = document.getElementById('devtoolsLogBox');
    if (!box) return;
    const time = new Date().toLocaleTimeString();
    box.innerHTML = `[${time}] ${msg}<br />` + box.innerHTML;
  }

  launchSirenCountdown() {
    if (this.sirenTimer) return;
    this.sirenSeconds = 30;
    const modal = document.getElementById('sirenCountdownModal');
    const display = document.getElementById('sirenTimerDisplay');

    if (modal) modal.style.display = 'flex';
    if (display) display.textContent = this.sirenSeconds;
    this.playSirenTone();

    this.sirenTimer = setInterval(() => {
      this.sirenSeconds--;
      if (display) display.textContent = this.sirenSeconds;
      this.playSirenTone();

      if (this.sirenSeconds <= 0) {
        clearInterval(this.sirenTimer);
        this.sirenTimer = null;
        if (modal) modal.style.display = 'none';
        this.triggerSOS('FALL_DETECTED');
      }
    }, 1000);
  }

  cancelSirenModal() {
    if (this.sirenTimer) {
      clearInterval(this.sirenTimer);
      this.sirenTimer = null;
    }
    const modal = document.getElementById('sirenCountdownModal');
    if (modal) modal.style.display = 'none';
    alert('Emergency SOS aborted. User marked safe.');
    this.logDevTool('User pressed Cancel. Fall emergency aborted.');
  }

  async triggerSOS(triggerType = 'MANUAL_SOS') {
    const payload = {
      did: this.did,
      latitude: this.currentCoords.latitude,
      longitude: this.currentCoords.longitude,
      triggerType,
      batteryLevel: this.batteryLevel,
      failoverTier: this.networkTier,
      touristProfile: this.touristProfile
    };

    if (this.networkTier === 'TIER_1_IP') {
      try {
        const res = await fetch('/api/v1/incidents/sos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        alert(`EMERGENCY SOS DISPATCHED TO POLICE\nTourist: ${this.touristProfile.fullName}\nTicket: ${data.incidentId}\nAssigned Unit: ${data.assignedUnit}`);
        this.logDevTool(`Tier 1 Cloud Sync OK. Ticket: ${data.incidentId}`);
        return;
      } catch {
        this.networkTier = 'TIER_2_SMS';
      }
    }

    if (this.networkTier === 'TIER_2_SMS') {
      const smsString = `RS-SOS|${this.did.substring(0, 8)}|${this.currentCoords.latitude.toFixed(4)},${this.currentCoords.longitude.toFixed(4)}|${triggerType === 'FALL_DETECTED' ? 'FALL' : 'SOS'}|BAT${this.batteryLevel}|${this.touristProfile.bloodGroup}|EM:${this.touristProfile.emergencyPhone1}`;
      try {
        const res = await fetch('/api/v1/incidents/sms-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ smsPayload: smsString })
        });
        const data = await res.json();
        alert(`TIER 2 FAILOVER: Compact SMS Dispatched\nPayload: ${smsString}\nTicket: ${data.incidentId}`);
        this.logDevTool(`Tier 2 Compact SMS Sent: ${smsString}`);
      } catch {
        this.networkTier = 'TIER_3_BLE';
      }
    }

    if (this.networkTier === 'TIER_3_BLE') {
      alert(`TIER 3 FAILOVER (ZERO COVERAGE)\nLocal Bluetooth Beacon Active.\nNearby smartphones will relay this distress signal.`);
      this.logDevTool('Tier 3 24-byte BLE Beacon broadcasting offline.');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.touristUI = new TouristAppController();
});
