class GeofenceService {
  /**
   * Ray-Casting Point-in-Polygon (PIP) Algorithm
   * Determines if point (lat, lon) is inside polygon coordinates [[lat, lon], ...]
   */
  static isPointInPolygon(point, polygon) {
    const [x, y] = [point.latitude, point.longitude];
    let isInside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0];
      const yi = polygon[i][1];
      const xj = polygon[j][0];
      const yj = polygon[j][1];

      const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (intersect) {
        isInside = !isInside;
      }
    }

    return isInside;
  }

  /**
   * Haversine formula to compute great-circle distance between two points in meters
   */
  static getDistanceMeters(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Evaluates if coordinates breach any active danger zones
   */
  static evaluateHazards(coordinates, activePolygons) {
    const breachedZones = [];

    for (const zone of activePolygons) {
      if (!zone.isActive || !zone.coordinates || zone.coordinates.length < 3) continue;

      const inside = this.isPointInPolygon(coordinates, zone.coordinates);
      if (inside) {
        breachedZones.push({
          zoneId: zone.id,
          zoneName: zone.name,
          hazardType: zone.hazardType,
          severity: zone.severity
        });
      }
    }

    return breachedZones;
  }
}

module.exports = GeofenceService;
