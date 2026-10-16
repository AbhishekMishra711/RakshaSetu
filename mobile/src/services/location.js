import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HAZARD_ZONES } from '../constants/hazards';

const STORAGE_KEY_GPS_HISTORY = '@raksha_gps_history';

/**
 * Calculates Haversine distance in meters between two coordinates
 */
export function getHaversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Ray-Casting algorithm for Point-In-Polygon containment test
 * Runs 100% offline directly on the device
 */
export function isPointInPolygon(point, polygon) {
  const { latitude: x, longitude: y } = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].latitude;
    const yi = polygon[i].longitude;
    const xj = polygon[j].latitude;
    const yj = polygon[j].longitude;

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Evaluates current GPS location against all known hazard zones
 */
export function checkHazardZones(lat, lon, activePolygons = HAZARD_ZONES) {
  const point = { latitude: lat, longitude: lon };
  const breaches = [];
  const warnings = [];

  const zones = (activePolygons && activePolygons.length > 0) ? activePolygons : HAZARD_ZONES;

  for (const zone of zones) {
    if (!zone.coordinates || zone.coordinates.length < 3) continue;
    
    // Normalize coordinates format (support both [{latitude, longitude}] and [[lat, lon]])
    const normalizedCoords = zone.coordinates.map(c => {
      if (Array.isArray(c)) return { latitude: c[0], longitude: c[1] };
      return c;
    });

    // 1. Exact polygon containment check
    const isInside = isPointInPolygon(point, normalizedCoords);
    if (isInside) {
      breaches.push(zone);
      continue;
    }

    // 2. Proximity check (<500m buffer)
    for (const vertex of normalizedCoords) {
      const dist = getHaversineDistanceMeters(lat, lon, vertex.latitude, vertex.longitude);
      if (dist < 500) {
        warnings.push({
          ...zone,
          distanceMeters: Math.round(dist)
        });
        break;
      }
    }
  }

  return { breaches, warnings };
}

/**
 * Determines whether user is inside or within thresholdMeters of any restricted zone
 * Used for adaptive battery-saving GPS duty-cycling (60-90s near/inside vs 300s far away).
 */
export function isNearOrInsideRestrictedZone(lat, lon, thresholdMeters = 500, activePolygons = HAZARD_ZONES) {
  const { breaches, warnings } = checkHazardZones(lat, lon, activePolygons);
  if (breaches.length > 0) return { isNear: true, reason: 'INSIDE_RESTRICTED_ZONE', breaches };
  
  const nearWarning = warnings.find(w => w.distanceMeters <= thresholdMeters);
  if (nearWarning) {
    return { isNear: true, reason: 'NEAR_RESTRICTED_ZONE', distanceMeters: nearWarning.distanceMeters };
  }
  return { isNear: false, reason: 'CLEAR_SAFE_TERRAIN' };
}

/**
 * Records a new distinct coordinate in local storage (keeps up to 10 distinct coordinates)
 * Ignores micro-jitter (< 10m movement) to preserve exact distinct path.
 */
export async function saveDistinctGpsLocation(coord) {
  if (!coord || !coord.latitude || !coord.longitude) return [];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_GPS_HISTORY);
    let history = raw ? JSON.parse(raw) : [];

    const newEntry = {
      latitude: Number(coord.latitude.toFixed(6)),
      longitude: Number(coord.longitude.toFixed(6)),
      altitude: coord.altitude ? Number(coord.altitude.toFixed(1)) : null,
      accuracy: coord.accuracy ? Math.round(coord.accuracy) : null,
      timestamp: Date.now()
    };

    if (history.length > 0) {
      const last = history[history.length - 1];
      const dist = getHaversineDistanceMeters(last.latitude, last.longitude, newEntry.latitude, newEntry.longitude);
      // Only record if distinct (> 10m away from last saved position)
      if (dist < 10) {
        return history;
      }
    }

    history.push(newEntry);
    if (history.length > 10) {
      history = history.slice(-10); // Keep only last 10 distinct
    }

    await AsyncStorage.setItem(STORAGE_KEY_GPS_HISTORY, JSON.stringify(history));
    return history;
  } catch (err) {
    console.warn('[GPS History Save Error]', err.message);
    return [];
  }
}

/**
 * Retrieves the last 10 distinct GPS coordinates saved on device
 */
export async function getDistinctGpsLocations() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_GPS_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Requests location permission and returns status
 */
export async function requestLocationPermissions() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (err) {
    console.warn('[Location] Permission error:', err);
    return false;
  }
}

