// Tactical Hazard Geofences for Offline Point-in-Polygon Computation
export const HAZARD_ZONES = [
  {
    id: 'HZ-ROHTANG-01',
    name: 'Rohtang Ridge North Face',
    sub: 'Crevasse Hazard Zone',
    severity: 'CRITICAL',
    type: 'CLIFF_FALL',
    coordinates: [
      { latitude: 32.3710, longitude: 77.2460 },
      { latitude: 32.3735, longitude: 77.2490 },
      { latitude: 32.3695, longitude: 77.2530 },
      { latitude: 32.3670, longitude: 77.2485 }
    ]
  },
  {
    id: 'HZ-SOLANG-02',
    name: 'Solang Valley River Basin',
    sub: 'Flash Flood Perimeter',
    severity: 'HIGH_ALERT',
    type: 'FLOOD_ZONE',
    coordinates: [
      { latitude: 32.3150, longitude: 77.1550 },
      { latitude: 32.3190, longitude: 77.1580 },
      { latitude: 32.3160, longitude: 77.1640 },
      { latitude: 32.3120, longitude: 77.1600 }
    ]
  },
  {
    id: 'HZ-BHRIGU-03',
    name: 'Bhrigu High Altitude Scree',
    sub: 'Avalanche Risk Sector',
    severity: 'EXTREME',
    type: 'AVALANCHE',
    coordinates: [
      { latitude: 32.2850, longitude: 77.2050 },
      { latitude: 32.2900, longitude: 77.2120 },
      { latitude: 32.2820, longitude: 77.2180 },
      { latitude: 32.2780, longitude: 77.2090 }
    ]
  }
];

// Mission-Critical Clean Light Theme Palette (Calm, panic-free, daylight-readable)
export const THEME = {
  bg: '#F2EFE7',              // Calming Off-White / Cream Paper
  surface: '#FFFFFF',         // Crisp White Card
  surfaceElevated: '#F8F6F0', // Soft elevated container
  surfaceHighlight: '#EAE6DC',
  border: '#DCD7CB',          // Subtle warm divider
  borderSubtle: '#E8E4DA',
  borderActive: '#3368A0',
  textPrimary: '#1E293B',     // Deep legible slate
  textSecondary: '#64748B',   // Muted slate
  textTertiary: '#94A3B8',
  primary: '#3368A0',         // Classic Navy (#3368A0)
  primaryLight: '#66A3BF',    // Soft Muted Blue (#66A3BF)
  danger: '#BD4444',          // Pastel Red (#BD4444)
  dangerWarm: '#E76F51',      // Warm Terracotta / Coral (#E76F51)
  dangerGlow: 'rgba(189, 68, 68, 0.22)',
  dangerBg: '#FDF0EE',        // Gentle soft pastel red background
  warning: '#E76F51',
  warningBg: '#FEF3F0',
  success: '#16A34A',
  successBg: '#F0FDF4',
  info: '#3368A0',
  infoBg: '#F0F7FB',
  accent: '#66A3BF'
};
