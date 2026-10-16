import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { HAZARD_ZONES, THEME } from '../constants/hazards';
import { RadarIcon } from './Icons';

export default function RadarGeofenceView({ hazardStatus }) {
  const breaches = hazardStatus?.breaches || [];
  const warnings = hazardStatus?.warnings || [];

  const isCritical = breaches.length > 0;
  const isWarning = warnings.length > 0;

  return (
    <View style={styles.container}>
      {/* Alert Banner if hazard detected */}
      {isCritical && (
        <View style={styles.criticalBanner}>
          <Text style={styles.bannerTitle}>GEOFENCE PERIMETER BREACH</Text>
          <Text style={styles.bannerText}>
            You have entered {breaches.map((b) => b.name).join(', ')}. Evacuate to safe zone immediately.
          </Text>
        </View>
      )}

      {isWarning && !isCritical && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningBannerTitle}>HAZARD PROXIMITY ADVISORY</Text>
          <Text style={styles.warningBannerText}>
            Approaching {warnings[0].name} ({warnings[0].distanceMeters}m). Exercise extreme caution.
          </Text>
        </View>
      )}

      {/* Hazard Zones Monitor */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <RadarIcon size={18} color={THEME.info} />
            <Text style={styles.cardTitle}>OFFLINE HAZARD RADAR</Text>
          </View>
          <View style={styles.badgePill}>
            <Text style={styles.badgePillText}>3 MONITORED ZONES</Text>
          </View>
        </View>

        <Text style={styles.desc}>
          On-device Point-in-Polygon Ray-Casting runs continuously without requiring internet or cellular connectivity.
        </Text>

        <View style={styles.list}>
          {HAZARD_ZONES.map((zone) => {
            const isBreached = breaches.some((b) => b.id === zone.id);
            const warningMatch = warnings.find((w) => w.id === zone.id);

            let statusTag = 'SECURE';
            let tagColor = THEME.success;
            let tagBg = THEME.successBg;

            if (isBreached) {
              statusTag = 'BREACHED';
              tagColor = THEME.danger;
              tagBg = THEME.dangerBg;
            } else if (warningMatch) {
              statusTag = `${warningMatch.distanceMeters}m PROXIMITY`;
              tagColor = THEME.warning;
              tagBg = THEME.warningBg;
            }

            return (
              <View key={zone.id} style={styles.zoneItem}>
                <View style={styles.zoneInfo}>
                  <Text style={styles.zoneName}>{zone.name}</Text>
                  <Text style={styles.zoneSub}>{zone.sub || zone.type}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: tagBg }]}>
                  <Text style={[styles.statusBadgeText, { color: tagColor }]}>
                    {statusTag}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 4
  },
  criticalBanner: {
    backgroundColor: THEME.dangerBg,
    borderColor: THEME.danger,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: THEME.danger,
    letterSpacing: 0.6,
    marginBottom: 4
  },
  bannerText: {
    fontSize: 12,
    color: THEME.textPrimary,
    lineHeight: 18
  },
  warningBanner: {
    backgroundColor: THEME.warningBg,
    borderColor: THEME.warning,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12
  },
  warningBannerTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: THEME.warning,
    letterSpacing: 0.6,
    marginBottom: 4
  },
  warningBannerText: {
    fontSize: 12,
    color: THEME.textPrimary,
    lineHeight: 18
  },
  card: {
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 16,
    padding: 16
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.textPrimary,
    letterSpacing: 0.6
  },
  badgePill: {
    backgroundColor: THEME.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border
  },
  badgePillText: {
    fontSize: 8,
    fontWeight: '800',
    color: THEME.info,
    letterSpacing: 0.5
  },
  desc: {
    fontSize: 11,
    color: THEME.textSecondary,
    lineHeight: 16,
    marginBottom: 14
  },
  list: {
    gap: 10
  },
  zoneItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.surfaceElevated,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.borderSubtle
  },
  zoneInfo: {
    flex: 1,
    marginRight: 10
  },
  zoneName: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary
  },
  zoneSub: {
    fontSize: 10,
    color: THEME.textSecondary,
    marginTop: 2
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5
  }
});
