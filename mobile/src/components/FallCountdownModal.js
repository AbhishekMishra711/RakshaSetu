import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { THEME } from '../constants/hazards';

export default function FallCountdownModal({ visible, peakSVM, onCancel, onConfirmDispatch }) {
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    let timer = null;
    if (visible) {
      setSecondsLeft(30);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      timer = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            onConfirmDispatch();
            return 0;
          }
          // Tactical haptic tick every 2 seconds
          if (prev % 2 === 0) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.statusDot} />
            <Text style={styles.title}>IMPACT ANOMALY DETECTED</Text>
          </View>

          <Text style={styles.subtext}>
            On-device kinematic sensor detected a high-G deceleration spike ({peakSVM || '2.85'}g).
            Emergency dispatch countdown engaged.
          </Text>

          <View style={styles.countdownContainer}>
            <Text style={styles.countdownValue}>{secondsLeft}</Text>
            <Text style={styles.countdownUnit}>SECONDS UNTIL RESCUE DISPATCH</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Automatic SOS will broadcast exact GPS satellite fix to Search & Rescue authorities if not aborted.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.cancelButton}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              onCancel();
            }}
          >
            <Text style={styles.cancelButtonText}>ABORT (I AM OKAY / FALSE ALARM)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.immediateButton}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              onConfirmDispatch();
            }}
          >
            <Text style={styles.immediateButtonText}>DISPATCH SOS IMMEDIATELY</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: THEME.surface,
    borderWidth: 2,
    borderColor: THEME.danger,
    borderRadius: 8,
    padding: 20
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: THEME.danger,
    marginRight: 8
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.danger,
    letterSpacing: 0.5
  },
  subtext: {
    fontSize: 13,
    color: THEME.textPrimary,
    lineHeight: 18,
    marginBottom: 20
  },
  countdownContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.dangerBg,
    borderWidth: 1,
    borderColor: THEME.dangerDark,
    borderRadius: 6,
    paddingVertical: 18,
    marginBottom: 16
  },
  countdownValue: {
    fontSize: 48,
    fontWeight: '800',
    color: THEME.danger,
    fontFamily: 'monospace'
  },
  countdownUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    letterSpacing: 0.8,
    marginTop: 4
  },
  infoBox: {
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 20
  },
  infoText: {
    fontSize: 12,
    color: THEME.textSecondary,
    lineHeight: 16
  },
  cancelButton: {
    backgroundColor: THEME.successBg,
    borderWidth: 1,
    borderColor: THEME.success,
    borderRadius: 6,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10
  },
  cancelButtonText: {
    color: THEME.success,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.5
  },
  immediateButton: {
    backgroundColor: THEME.danger,
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: 'center'
  },
  immediateButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5
  }
});
