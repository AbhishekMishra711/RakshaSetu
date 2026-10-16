import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import * as Haptics from 'expo-haptics';
import { THEME } from '../constants/hazards';

export default function TacticalSOSButton({
  onHoldComplete3Sec,
  onHoldChange,
  isDispatching
}) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.35)).current;

  // Active Hold State
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 100
  const [secondsRemaining, setSecondsRemaining] = useState(3);
  const [showWarning, setShowWarning] = useState(false);

  const holdIntervalRef = useRef(null);
  const holdStartTimeRef = useRef(null);
  const lastSecondNotifiedRef = useRef(3);
  const holdTriggeredRef = useRef(false);
  const warningTimerRef = useRef(null);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true
          })
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0.12,
            duration: 1500,
            useNativeDriver: true
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.35,
            duration: 1500,
            useNativeDriver: true
          })
        ])
      ])
    );
    pulseLoop.start();

    return () => {
      pulseLoop.stop();
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, []);

  const handlePressIn = () => {
    if (isDispatching) return;

    holdTriggeredRef.current = false;
    setShowWarning(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    setIsHolding(true);
    setHoldProgress(0);
    setSecondsRemaining(3);
    lastSecondNotifiedRef.current = 3;
    holdStartTimeRef.current = Date.now();

    if (onHoldChange) onHoldChange(true);

    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);

    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartTimeRef.current;
      const progress = Math.min(100, Math.floor((elapsed / 3000) * 100));
      setHoldProgress(progress);

      const rem = Math.max(0, Math.ceil((3000 - elapsed) / 1000));
      setSecondsRemaining(rem);

      if (rem < lastSecondNotifiedRef.current) {
        lastSecondNotifiedRef.current = rem;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      if (elapsed >= 3000) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
        holdTriggeredRef.current = true;
        setIsHolding(false);
        setHoldProgress(100);
        if (onHoldChange) onHoldChange(false);

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

        if (onHoldComplete3Sec) {
          onHoldComplete3Sec();
        }
      }
    }, 40);
  };

  const handlePressOut = () => {
    const elapsed = holdStartTimeRef.current ? (Date.now() - holdStartTimeRef.current) : 0;

    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }

    setIsHolding(false);
    setHoldProgress(0);
    setSecondsRemaining(3);

    if (onHoldChange) onHoldChange(false);

    // If released before 3 seconds and not already dispatched
    if (!holdTriggeredRef.current && elapsed > 0 && elapsed < 3000 && !isDispatching) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setShowWarning(true);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      warningTimerRef.current = setTimeout(() => {
        setShowWarning(false);
      }, 3000);
    }
  };

  const handlePress = () => {
    // Single tap alone does NOT trigger SOS - only 3 second hold is allowed
    if (isDispatching) return;
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setShowWarning(true);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    warningTimerRef.current = setTimeout(() => {
      setShowWarning(false);
    }, 3000);
  };

  return (
    <View style={styles.container}>
      {/* Outer Soft Pastel Red Pulse Ring */}
      <Animated.View
        style={[
          styles.ambientPulseRing,
          {
            transform: [{ scale: pulseAnim }],
            opacity: pulseOpacity
          }
        ]}
      />

      {/* Main Tactile Pastel Red SOS Button */}
      <TouchableOpacity
        activeOpacity={0.88}
        disabled={isDispatching}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={[styles.sosButton, isDispatching && styles.sosButtonDisabled]}
      >
        {/* Inner Core */}
        <View style={[styles.coreRing, isHolding && styles.coreRingHolding]}>
          {isHolding ? (
            <View style={styles.holdingContent}>
              <Text style={styles.holdingCountdown}>{secondsRemaining}s</Text>
              <Text style={styles.holdingLabel}>HOLD FOR SOS</Text>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${holdProgress}%` }]} />
              </View>
            </View>
          ) : (
            <>
              <View style={styles.emergencyIconRing}>
                <Text style={styles.alertSymbol}>!</Text>
              </View>

              <Text style={styles.sosHeadline}>
                {isDispatching ? 'SENDING' : 'SOS'}
              </Text>

              <Text style={styles.sosSubtext}>
                {isDispatching
                  ? 'ALERTING AUTHORITIES...'
                  : 'PRESS & HOLD\n3 SECONDS'}
              </Text>
            </>
          )}
        </View>
      </TouchableOpacity>

      {/* Guidance Callout */}
      <View style={[styles.guidanceBox, showWarning && styles.guidanceBoxWarning]}>
        <Text style={[styles.guidanceText, showWarning && styles.guidanceTextWarning]}>
          {isDispatching
            ? '🚨 Transmitting emergency distress packet to rescue grid...'
            : isHolding
            ? `Hold down for ${secondsRemaining} more second${secondsRemaining === 1 ? '' : 's'} to dispatch!`
            : showWarning
            ? '⚠️ HOLD FOR FULL 3 SECONDS TO TRIGGER SOS'
            : 'Press and hold button for 3 seconds to trigger SOS'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
    position: 'relative'
  },
  ambientPulseRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#BD4444',
    zIndex: 1
  },
  sosButton: {
    zIndex: 2,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#BD4444', // Pastel Red (#BD4444)
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#FDF0EE',
    shadowColor: '#BD4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8
  },
  sosButtonDisabled: {
    opacity: 0.65
  },
  coreRing: {
    width: 188,
    height: 188,
    borderRadius: 94,
    backgroundColor: '#AA3838', // Deep pastel red core
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12
  },
  coreRingHolding: {
    backgroundColor: '#8F2626' // Darker red during hold
  },
  holdingContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%'
  },
  holdingCountdown: {
    fontSize: 50,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 54
  },
  holdingLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFD7D7',
    letterSpacing: 1,
    marginTop: 2,
    marginBottom: 8
  },
  progressBarBg: {
    width: 120,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 4,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 4
  },
  emergencyIconRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  alertSymbol: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 22
  },
  sosHeadline: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2
  },
  sosSubtext: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.8,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 14
  },
  guidanceBox: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    maxWidth: 320,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },
  guidanceBoxWarning: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5'
  },
  guidanceText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 16
  },
  guidanceTextWarning: {
    color: '#BD4444',
    fontWeight: '800'
  }
});
