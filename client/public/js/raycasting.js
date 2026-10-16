/**
 * RakshaSetu - Edge Point-in-Polygon (Ray-Casting) Engine
 * Operates strictly on-device in memory without network dependency.
 */

window.RayCastingEngine = {
  /**
   * Evaluates if point [lat, lon] is geometrically inside polygon [[lat, lon], ...]
   */
  isPointInPolygon: function (point, polygon) {
    const x = point.latitude;
    const y = point.longitude;
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0];
      const yi = polygon[i][1];
      const xj = polygon[j][0];
      const yj = polygon[j][1];

      const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (intersect) {
        inside = !inside;
      }
    }
    return inside;
  },

  /**
   * Great-circle distance using Haversine formula in meters
   */
  distanceMeters: function (lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  },

  /**
   * Checks current coordinates against offline cached hazard polygons
   */
  checkHazards: function (currentCoords, hazardZones) {
    const breaches = [];
    if (!hazardZones || !Array.isArray(hazardZones)) return breaches;

    for (let i = 0; i < hazardZones.length; i++) {
      const zone = hazardZones[i];
      if (!zone.isActive || !zone.coordinates || zone.coordinates.length < 3) continue;

      if (this.isPointInPolygon(currentCoords, zone.coordinates)) {
        breaches.push({
          id: zone.id,
          name: zone.name,
          type: zone.hazardType,
          severity: zone.severity
        });
      }
    }
    return breaches;
  }
};
