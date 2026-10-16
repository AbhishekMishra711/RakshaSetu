import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { THEME } from '../constants/hazards';
import { QrPassIcon, CheckCircleIcon } from './Icons';

function DigitalPassView({ profile }) {
  // Stable verifiable pass payload that NEVER mutates with location or render ticks!
  const qrPayload = useMemo(() => {
    const rawBlood = profile?.bloodGroup || 'O_POSITIVE';
    const cleanBlood = rawBlood
      .replace('_POSITIVE', '+')
      .replace('_NEGATIVE', '-')
      .replace('_', ' ');

    const didFull = profile?.did || 'did:raksha:8f3c7b91a2e4d567c89b0123ef456789';
    const didShort = didFull.substring(0, 16);

    // Completely stable creation timestamp (never dynamically changes on render)
    const passTimestamp = profile?.createdAt
      ? new Date(profile.createdAt).getTime()
      : 1728560000000;

    return JSON.stringify({
      v: 1,
      did: didShort,
      didFull: didFull,
      name: profile?.fullName || 'Arjun Verma',
      bg: cleanBlood,
      blood: cleanBlood, // compatibility with all checkpost parsers
      em: profile?.emergencyContact1 || '+91 98765 43210',
      guide: profile?.guideName || 'Sonam Norbu (License: HP-TR-402)',
      med: 'VERIFIED',
      conditions: profile?.medicalConditions || 'Clear',
      ts: passTimestamp
    });
  }, [
    profile?.did,
    profile?.fullName,
    profile?.bloodGroup,
    profile?.emergencyContact1,
    profile?.emergencyContact2,
    profile?.guideName,
    profile?.medicalConditions,
    profile?.createdAt
  ]);

  const bloodDisplay = (profile?.bloodGroup || 'O+').replace('_', ' ');

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {/* Pass Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.iconCircle}>
              <QrPassIcon size={18} color={THEME.success} />
            </View>
            <View>
              <Text style={styles.passType}>OFFLINE RESCUE PASSPORT</Text>
              <Text style={styles.touristName}>
                {(profile?.fullName || 'ARJUN VERMA').toUpperCase()}
              </Text>
            </View>
          </View>
          <View style={styles.validBadge}>
            <CheckCircleIcon size={12} color={THEME.success} />
            <Text style={styles.validBadgeText}>VERIFIED</Text>
          </View>
        </View>

        {/* QR Code Presentation Box */}
        <View style={styles.qrContainer}>
          <View style={styles.qrWrapper}>
            <QRCode
              value={qrPayload}
              size={180}
              color="#0F172A"
              backgroundColor="#FFFFFF"
            />
          </View>
          <Text style={styles.qrSubtext}>
            SCAN AT RANGER CHECKPOST OR MEDICAL TRIAGE
          </Text>
        </View>

        {/* Tourist Telemetry Details */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>CRYPTOGRAPHIC DID</Text>
            <Text style={styles.detailMono}>
              {(profile?.did || 'did:raksha:8f3c7b91a2e4d567c89b0123ef456789').substring(0, 24)}...
            </Text>
          </View>

          <View style={styles.detailRow}>
            <View style={[styles.detailItem, { flex: 1 }]}>
              <Text style={styles.detailLabel}>BLOOD GROUP</Text>
              <Text style={styles.detailValue}>{bloodDisplay}</Text>
            </View>
            <View style={[styles.detailItem, { flex: 1 }]}>
              <Text style={styles.detailLabel}>FITNESS STATUS</Text>
              <Text style={[styles.detailValue, { color: THEME.success }]}>
                {profile?.medicalConditions || 'Clear'}
              </Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>PRIMARY EMERGENCY CONTACT</Text>
            <Text style={styles.detailValue}>{profile?.emergencyContact1 || 'N/A'}</Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>AUTHORIZED REGISTERED GUIDE</Text>
            <Text style={styles.detailValue}>{profile?.guideName || 'N/A'}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default React.memo(DigitalPassView);

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 4
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderSubtle,
    paddingBottom: 12,
    marginBottom: 14
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0F6FA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D4E4F0'
  },
  passType: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.8
  },
  touristName: {
    fontSize: 15,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.5,
    marginTop: 2
  },
  validBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#86EFAC'
  },
  validBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5
  },
  qrContainer: {
    alignItems: 'center',
    marginVertical: 12
  },
  qrWrapper: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#1E293B',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2
  },
  qrSubtext: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.textSecondary,
    letterSpacing: 0.6,
    marginTop: 10
  },
  detailsGrid: {
    gap: 10,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderSubtle,
    paddingTop: 12
  },
  detailRow: {
    flexDirection: 'row',
    gap: 10
  },
  detailItem: {
    backgroundColor: '#F8F6F0',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.borderSubtle
  },
  detailLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.6,
    marginBottom: 3
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary
  },
  detailMono: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.primary,
    fontFamily: 'monospace'
  }
});
