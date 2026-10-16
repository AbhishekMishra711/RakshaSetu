import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { THEME } from '../constants/hazards';
import { ShieldIcon, NavigationGpsIcon } from './Icons';

export default function TelemetryHUD({
  locationData,
  batteryData,
  serverStatus,
  touristProfile,
  isNearHazard,
  hazardDistance
}) {
  const isOnline = serverStatus?.online;
  const coords = locationData?.coords;

  return (
    <View style={styles.container}>
      {/* Sleek Top Telemetry Card */}
      <View style={styles.card}>
        {/* Row 1: Profile & Network/Battery Status */}
        <View style={styles.topRow}>
          <View style={styles.profileCol}>
            <View style={styles.avatarMini}>
              <ShieldIcon size={16} color={THEME.primary} />
            </View>
            <View>
              <Text style={styles.profileName} numberOfLines={1}>
                {touristProfile?.fullName || 'Verified Tourist'}
              </Text>
              <Text style={styles.profilePhone}>
                {touristProfile?.emergencyContact1 || touristProfile?.emergencyPhone1 || '+91 98765 43210'}
              </Text>
            </View>
          </View>

          <View style={styles.statusPills}>
            <View
              style={[
                styles.networkDot,
                { backgroundColor: isOnline ? THEME.success : THEME.warning }
              ]}
            />
            <Text style={styles.batteryText}>
              {batteryData?.percentage ?? '--'}% {batteryData?.isCharging ? '⚡' : ''}
            </Text>
          </View>
        </View>

        {/* Row 2: Clean GPS Coordinates */}
        <View style={styles.coordsRow}>
          <View style={styles.gpsIconBox}>
            <NavigationGpsIcon size={14} color={THEME.primary} />
          </View>
          <View style={styles.coordsCol}>
            <Text style={styles.coordsLabel}>DEVICE SATELLITE FIX</Text>
            <Text style={styles.coordsValue}>
              {coords
                ? `${coords.latitude.toFixed(5)}° N, ${coords.longitude.toFixed(5)}° E`
                : 'Acquiring high-accuracy GNSS...'}
            </Text>
          </View>
          {coords?.accuracy ? (
            <View style={styles.accuracyBadge}>
              <Text style={styles.accuracyText}>±{Math.round(coords.accuracy)}m</Text>
            </View>
          ) : null}
        </View>

        {/* Row 3: Adaptive Duty Cycle & Power Optimization Banner */}
        <View
          style={[
            styles.adaptiveBanner,
            isNearHazard ? styles.adaptiveBannerNear : styles.adaptiveBannerSafe
          ]}
        >
          <View
            style={[
              styles.dutyIndicatorDot,
              { backgroundColor: isNearHazard ? THEME.danger : THEME.success }
            ]}
          />
          <Text style={styles.adaptiveBannerText}>
            {isNearHazard
              ? `RESTRICTED ZONE NEAR (${hazardDistance ? `${hazardDistance}m` : 'ALERT'}) • 60-90s GPS DUTY`
              : 'SAFE TERRAIN ZONE • 5-MIN BATTERY-SAVER GPS'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 10
  },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderSubtle
  },
  profileCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  avatarMini: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F6FA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D4E4F0'
  },
  profileName: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.textPrimary,
    letterSpacing: 0.2
  },
  profilePhone: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginTop: 1
  },
  statusPills: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.borderSubtle,
    gap: 6
  },
  networkDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  batteryText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    fontFamily: 'monospace'
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10
  },
  gpsIconBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F0F6FA',
    alignItems: 'center',
    justifyContent: 'center'
  },
  coordsCol: {
    flex: 1
  },
  coordsLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.5
  },
  coordsValue: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary,
    fontFamily: 'monospace',
    marginTop: 2
  },
  accuracyBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  accuracyText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.textSecondary
  },
  adaptiveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 7
  },
  adaptiveBannerSafe: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7'
  },
  adaptiveBannerNear: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2'
  },
  dutyIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  adaptiveBannerText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: THEME.textPrimary,
    letterSpacing: 0.4
  }
});
