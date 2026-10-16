import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';

// Current machine network IPs from environment
const FALLBACK_IPS = [
  '192.168.0.101',    // Current Host PC Wi-Fi
  '10.48.174.182',    // Previous Wi-Fi IP
  '10.10.0.229',      // Previous Wi-Fi IP
  '192.168.137.1',    // Host PC Mobile Hotspot
  '10.0.2.2',         // Android Emulator host loopback
  '127.0.0.1',        // Localhost loopback
  'localhost'
];

const DEFAULT_SERVER_URL = 'http://192.168.0.101:5000';
const STORAGE_KEY_SERVER = '@raksha_server_url';
const STORAGE_KEY_QUEUE = '@raksha_distress_queue';
const STORAGE_KEY_PROFILE = '@raksha_tourist_profile';

export const DEFAULT_PROFILE = {
  fullName: 'Abhishek Mishra',
  age: '22',
  gender: 'MALE',
  bloodGroup: 'B+',
  emergencyContact1: '+91 98765 43210',
  emergencyContact2: '+91 91234 56789',
  guideName: 'Suresh Sharma',
  medicalConditions: 'Fit / Acclimatized',
  did: 'did:raksha:8f3c7b91a2e4d567c89b0123ef456789',
  createdAt: '2026-10-10T10:00:00.000Z'
};

/**
 * Extracts host IP dynamically from Metro Bundler / Expo Go connection
 */
export function getAutoDetectedHost() {
  try {
    // 1. Check Expo Constants hostUri (e.g. "10.10.0.229:8081" or "192.168.137.1:8081")
    const hostUri =
      Constants.expoConfig?.hostUri ||
      Constants.manifest2?.extra?.expoClient?.hostUri ||
      Constants.manifest?.debuggerHost;
    if (hostUri) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
        return ip;
      }
    }

    // 2. Check React Native Dev scriptURL (e.g. "http://10.10.0.229:8081/index.bundle...")
    const scriptURL = NativeModules?.SourceCode?.scriptURL;
    if (scriptURL) {
      const match = scriptURL.match(/https?:\/\/([^/:]+)/);
      if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
        return match[1];
      }
    }
  } catch (e) {
    console.warn('[AutoDetectHost Error]:', e.message);
  }
  return null;
}

/**
 * Returns list of potential gateway endpoints to probe
 */
export function getCandidateGatewayUrls() {
  const candidates = [];
  const detected = getAutoDetectedHost();
  if (detected) {
    candidates.push(`http://${detected}:5000`);
  }
  for (const ip of FALLBACK_IPS) {
    candidates.push(`http://${ip}:5000`);
  }
  return [...new Set(candidates)];
}

/**
 * Automatically probes candidate gateway endpoints and returns the active one
 */
export async function autoDiscoverServerUrl() {
  const candidates = getCandidateGatewayUrls();

  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(`${url}/api/health`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.status === 'ONLINE') {
          console.log(`[Gateway Auto-Discovery] Connected to: ${url}`);
          await setServerUrl(url);
          // Flush any offline queued alerts immediately upon connecting
          flushOfflineDistressQueue(url).catch(() => {});
          return { url, data, online: true };
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Gets configured Gateway URL with automatic migration from stale IPs
 */
export async function getServerUrl() {
  try {
    // 1. Highest priority: Dynamic host IP from active Metro / Expo Go connection
    const detected = getAutoDetectedHost();
    if (detected) {
      return `http://${detected}:5000`;
    }

    const saved = await AsyncStorage.getItem(STORAGE_KEY_SERVER);
    // Ignore stale / dead IPs from previous setups
    if (saved && !saved.includes('192.168.0.102') && !saved.includes('10.10.0.229') && !saved.includes('10.48.174.182')) {
      return saved.trim();
    }

    return DEFAULT_SERVER_URL;
  } catch {
    return DEFAULT_SERVER_URL;
  }
}

/**
 * Sets configured Gateway URL
 */
export async function setServerUrl(url) {
  try {
    if (!url) return;
    const cleanUrl = url.trim().replace(/\/+$/, '');
    await AsyncStorage.setItem(STORAGE_KEY_SERVER, cleanUrl);
  } catch (err) {
    console.error('Failed to save server URL:', err);
  }
}

/**
 * Gets tourist profile
 */
export async function getTouristProfile() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY_PROFILE);
    if (saved) return JSON.parse(saved);
  } catch (err) {
    console.error('Failed to read tourist profile:', err);
  }
  return DEFAULT_PROFILE;
}

/**
 * Saves tourist profile
 */
export async function saveTouristProfile(profile) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to save profile:', err);
  }
}

const STORAGE_KEY_INCIDENT_HISTORY = '@raksha_incident_history';

/**
 * Saves an incident ticket to local device history
 */
export async function saveIncidentToHistory(incident) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_INCIDENT_HISTORY);
    const history = raw ? JSON.parse(raw) : [];
    // Unshift to keep newest first
    const updated = [incident, ...history.filter(i => i.id !== incident.id)].slice(0, 20);
    await AsyncStorage.setItem(STORAGE_KEY_INCIDENT_HISTORY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('[History Save Warning]', err.message);
    return [];
  }
}

/**
 * Retrieves past incident history from device storage
 */
export async function getIncidentHistory() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_INCIDENT_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Polls central authority server for live status of an incident
 */
export async function fetchIncidentStatus(incidentId) {
  try {
    const serverUrl = await getServerUrl();
    const res = await fetch(`${serverUrl}/api/v1/incidents/${incidentId}`);
    if (res.ok) {
      const data = await res.json();
      return data.incident;
    }
  } catch (e) {
    console.warn('[FetchIncidentStatus error]', e.message);
  }
  return null;
}

/**
 * Dispatches an SOS Distress Signal via Tier 1 IP with offline fallback & description
 */
export async function dispatchDistressSignal({
  triggerType = 'MANUAL_SOS',
  latitude,
  longitude,
  batteryLevel = 90,
  triageCategory = 'GENERAL_EMERGENCY',
  description = ''
}) {
  const profile = await getTouristProfile();
  let serverUrl = await getServerUrl();

  const packet = {
    did: profile.did,
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    triggerType,
    triageCategory,
    description: description.trim(),
    batteryLevel: parseInt(batteryLevel, 10) || 85,
    failoverTier: 1,
    timestamp: new Date().toISOString(),
    touristProfile: {
      fullName: profile.fullName || 'Abhishek Mishra',
      age: profile.age || '22',
      gender: profile.gender || 'MALE',
      bloodGroup: profile.bloodGroup || 'B+',
      emergencyContact1: profile.emergencyContact1 || profile.emergencyPhone1 || '+91 98765 43210',
      emergencyPhone1: profile.emergencyContact1 || profile.emergencyPhone1 || '+91 98765 43210',
      emergencyContact2: profile.emergencyContact2 || '',
      guideName: profile.guideName || 'Suresh Sharma',
      medicalConditions: profile.medicalConditions || 'Fit / Acclimatized'
    }
  };

  const executePost = async (targetBaseUrl) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500); // 2.5s swift timeout

    const res = await fetch(`${targetBaseUrl}/api/v1/incidents/sos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(packet),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      return data;
    }
    throw new Error(`Server returned HTTP ${res.status}`);
  };

  try {
    const response = await executePost(serverUrl);
    // Flush any pending queue as connection is healthy
    flushOfflineDistressQueue(serverUrl).catch(() => {});

    // Save to real device incident history
    const historyItem = {
      id: response.incidentId || response.incident?.id || `INC-${Date.now().toString().slice(-6)}`,
      timestamp: Date.now(),
      triggerType,
      description: description || 'Emergency Distress SOS Broadcasted',
      status: response.incident?.status || 'EN_ROUTE',
      priority: response.priority || 1,
      assignedUnit: response.assignedUnit || 'Local Quick Response Force',
      coords: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
      tier: 'TIER_1_IP'
    };
    await saveIncidentToHistory(historyItem);

    return { success: true, tier: 1, response, serverUrl, historyItem };
  } catch (err) {
    console.warn(`[SOS Direct Attempt Failed at ${serverUrl}]:`, err.message);

    // Auto-discover alternative candidate IP
    try {
      const discovered = await autoDiscoverServerUrl();
      if (discovered && discovered.url && discovered.url !== serverUrl) {
        console.log(`[SOS Retrying with auto-discovered IP]: ${discovered.url}`);
        const response = await executePost(discovered.url);
        flushOfflineDistressQueue(discovered.url).catch(() => {});

        const historyItem = {
          id: response.incidentId || response.incident?.id || `INC-${Date.now().toString().slice(-6)}`,
          timestamp: Date.now(),
          triggerType,
          description: description || 'Emergency Distress SOS Broadcasted',
          status: response.incident?.status || 'EN_ROUTE',
          priority: response.priority || 1,
          assignedUnit: response.assignedUnit || 'Local Quick Response Force',
          coords: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
          tier: 'TIER_1_IP'
        };
        await saveIncidentToHistory(historyItem);

        return { success: true, tier: 1, response, serverUrl: discovered.url, historyItem };
      }
    } catch (discoverErr) {
      console.warn('[SOS Auto-Discovery Retry Failed]:', discoverErr.message);
    }

    // Network completely unreachable -> Store in offline emergency queue (Store & Forward)
    console.warn('[SOS Tier 1 Failover Triggered]: Enqueuing offline distress packet.');
    await enqueueOfflineDistress(packet);

    const queuedItem = {
      id: `QUEUED-${Date.now().toString().slice(-6)}`,
      timestamp: Date.now(),
      triggerType,
      description: description || 'Offline Emergency Stored in Dispatch Queue',
      status: 'QUEUED_OFFLINE',
      priority: 1,
      assignedUnit: 'Pending Mesh / SMS Upload',
      coords: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
      tier: 'TIER_2_SMS_QUEUED'
    };
    await saveIncidentToHistory(queuedItem);

    return {
      success: true,
      tier: 2, // Offline SMS / Store-and-Forward simulation
      queued: true,
      error: err.message,
      historyItem: queuedItem
    };
  }
}

/**
 * Stores packet in offline store-and-forward queue
 */
async function enqueueOfflineDistress(packet) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_QUEUE);
    const queue = raw ? JSON.parse(raw) : [];
    queue.push(packet);
    await AsyncStorage.setItem(STORAGE_KEY_QUEUE, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to queue offline distress:', e);
  }
}

/**
 * Flushes all pending distress signals once server connectivity is established
 */
export async function flushOfflineDistressQueue(serverUrl) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_QUEUE);
    if (!raw) return 0;
    const queue = JSON.parse(raw);
    if (!Array.isArray(queue) || queue.length === 0) return 0;

    console.log(`[Offline Sync] Flushing ${queue.length} pending distress signals...`);
    const remaining = [];
    let flushedCount = 0;

    for (const packet of queue) {
      try {
        const res = await fetch(`${serverUrl}/api/v1/incidents/sos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...packet, failoverTier: 1, flushedFromOffline: true })
        });
        if (res.ok) {
          flushedCount++;
        } else {
          remaining.push(packet);
        }
      } catch {
        remaining.push(packet);
      }
    }

    if (remaining.length === 0) {
      await AsyncStorage.removeItem(STORAGE_KEY_QUEUE);
    } else {
      await AsyncStorage.setItem(STORAGE_KEY_QUEUE, JSON.stringify(remaining));
    }

    console.log(`[Offline Sync] Flushed ${flushedCount} distress signals to server.`);
    return flushedCount;
  } catch (err) {
    console.error('[Offline Sync Error]:', err);
    return 0;
  }
}

/**
 * Checks server health with auto-discovery fallback
 */
export async function checkServerHealth(explicitUrl = null) {
  const targetUrl = explicitUrl || (await getServerUrl());
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${targetUrl}/api/health`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      flushOfflineDistressQueue(targetUrl).catch(() => {});
      return { online: true, url: targetUrl, data };
    }

    if (!explicitUrl) {
      const discovered = await autoDiscoverServerUrl();
      if (discovered) return discovered;
    }
    return { online: false, url: targetUrl, status: res.status };
  } catch (err) {
    if (!explicitUrl) {
      const discovered = await autoDiscoverServerUrl();
      if (discovered) return discovered;
    }
    return { online: false, url: targetUrl, error: err.message };
  }
}

/**
 * Posts live location coordinates & last 10 distinct breadcrumbs to Central Command over HTTP
 */
export async function sendLiveLocationTelemetry(coords, battery = 80, breadcrumbs = []) {
  try {
    const profile = await getTouristProfile();
    const serverUrl = await getServerUrl();

    await fetch(`${serverUrl}/api/v1/tourists/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        did: profile.did,
        fullName: profile.fullName,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy || 5,
        speed: coords.speed || 0,
        batteryLevel: battery,
        breadcrumbs: breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : [{
          latitude: coords.latitude,
          longitude: coords.longitude,
          timestamp: Date.now()
        }]
      })
    });
  } catch {}
}
