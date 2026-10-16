class SMSParser {
  /**
   * Encodes emergency parameters into compact GSM 7-bit single SMS payload (< 160 chars)
   * Example: RS-SOS|8f9b2c1a|18.9224,72.8346|FALL|BAT42|O+|EM:+919876543210
   */
  static encode({ didShort, latitude, longitude, triggerType, batteryLevel, bloodGroup, emergencyPhone }) {
    const parts = [
      'RS-SOS',
      (didShort || 'UNKNOWN').substring(0, 8),
      `${Number(latitude).toFixed(4)},${Number(longitude).toFixed(4)}`,
      triggerType || 'SOS',
      `BAT${batteryLevel || 100}`,
      bloodGroup || 'UNK',
      `EM:${emergencyPhone || 'NA'}`
    ];
    return parts.join('|');
  }

  /**
   * Decodes incoming compact SMS string into structured incident record
   */
  static decode(rawSmsString) {
    if (!rawSmsString || typeof rawSmsString !== 'string') {
      throw new Error('Invalid SMS payload: must be non-empty string');
    }

    const trimmed = rawSmsString.trim();
    const parts = trimmed.split('|');

    if (parts[0] !== 'RS-SOS' || parts.length < 7) {
      throw new Error('Malformed RakshaSetu compact SMS payload structure');
    }

    const [header, didShort, coordsStr, trigger, batStr, bloodGroup, emergencyStr] = parts;
    const [latStr, lonStr] = coordsStr.split(',');

    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);

    if (isNaN(lat) || isNaN(lon)) {
      throw new Error('Invalid coordinates in SMS payload');
    }

    const batteryLevel = parseInt(batStr.replace('BAT', ''), 10) || 50;
    const emergencyPhone = emergencyStr.replace('EM:', '');

    return {
      didShort,
      latitude: lat,
      longitude: lon,
      triggerType: trigger === 'FALL' ? 'FALL_DETECTED' : trigger === 'GEO' ? 'GEOFENCE_BREACH' : 'MANUAL_SOS',
      batteryLevel,
      bloodGroup,
      emergencyPhone,
      rawPayload: trimmed,
      failoverTier: 'TIER_2_SMS',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = SMSParser;
