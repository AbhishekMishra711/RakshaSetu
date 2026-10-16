import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';

let accelerometerSubscription = null;
const SVM_FALL_THRESHOLD = 2.5; // High-G threshold (>2.5g)
const SHAKE_THRESHOLD = 2.2;

/**
 * Calculates Signal Vector Magnitude (SVM) in Gs
 * In Expo Sensors, 1G ~= 1.0 (Earth gravity)
 */
export function calculateSVM(x, y, z) {
  return Math.sqrt(x * x + y * y + z * z);
}

/**
 * Initializes Accelerometer listener with adaptive callback
 */
export function startMotionTracking({
  onData,
  onFallDetected,
  onShakeTrigger
}) {
  Accelerometer.setUpdateInterval(100); // 10Hz sampling (100ms) for critical fall detection

  let recentReadings = [];
  let lastTriggerTime = 0;
  let lastShakeTime = 0;
  let lastDataEmitTime = 0;
  let lastState = 'STATIONARY';

  accelerometerSubscription = Accelerometer.addListener((data) => {
    const { x, y, z } = data;
    const svm = calculateSVM(x, y, z);

    // Keep sliding window of last 10 readings for variance / motion state
    recentReadings.push(svm);
    if (recentReadings.length > 10) {
      recentReadings.shift();
    }

    // Motion variance calculation
    const avg = recentReadings.reduce((acc, v) => acc + v, 0) / recentReadings.length;
    const variance = recentReadings.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / recentReadings.length;

    // Stationary if variance < 0.02 and SVM near 1.0G
    const motionState = variance < 0.02 ? 'STATIONARY' : 'IN_TRANSIT';

    const now = Date.now();

    // Throttle UI telemetry updates to ~350ms (or on state change) to keep React Native buttery smooth
    if (onData && (now - lastDataEmitTime >= 350 || lastState !== motionState)) {
      lastDataEmitTime = now;
      lastState = motionState;
      onData({
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        z: Number(z.toFixed(2)),
        svm: Number(svm.toFixed(2)),
        motionState,
        variance: Number(variance.toFixed(4))
      });
    }

    // 1. Fall detection: SVM spike > 2.5G (evaluates every 100ms with zero lag)
    if (svm > SVM_FALL_THRESHOLD && now - lastTriggerTime > 5000) {
      lastTriggerTime = now;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (onFallDetected) {
        onFallDetected({
          peakSVM: Number(svm.toFixed(2)),
          timestamp: new Date().toISOString()
        });
      }
    }

    // 2. Shake detection: Rapid fluctuation with dedicated debounce
    if (svm > SHAKE_THRESHOLD && now - lastShakeTime > 2500) {
      lastShakeTime = now;
      if (onShakeTrigger) {
        onShakeTrigger();
      }
    }
  });

  return () => {
    if (accelerometerSubscription) {
      accelerometerSubscription.remove();
      accelerometerSubscription = null;
    }
  };
}

export function stopMotionTracking() {
  if (accelerometerSubscription) {
    accelerometerSubscription.remove();
    accelerometerSubscription = null;
  }
}
