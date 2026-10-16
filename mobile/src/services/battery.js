import * as Battery from 'expo-battery';

/**
 * Retrieves current battery percentage and charging state
 */
export async function getBatteryTelemetry() {
  try {
    const batteryLevel = await Battery.getBatteryLevelAsync();
    const batteryState = await Battery.getBatteryStateAsync();
    const isLowPowerMode = await Battery.isLowPowerModeEnabledAsync();

    // batteryLevel is a float between 0 and 1, or -1 if unsupported in simulator
    const percentage = batteryLevel >= 0 ? Math.round(batteryLevel * 100) : 85;

    let stateStr = 'UNPLUGGED';
    if (batteryState === Battery.BatteryState.CHARGING) stateStr = 'CHARGING';
    else if (batteryState === Battery.BatteryState.FULL) stateStr = 'FULL';

    return {
      percentage,
      isCharging: batteryState === Battery.BatteryState.CHARGING,
      state: stateStr,
      isLowPowerMode
    };
  } catch (err) {
    console.warn('[Battery] Telemetry read error:', err);
    return {
      percentage: 90,
      isCharging: false,
      state: 'UNPLUGGED',
      isLowPowerMode: false
    };
  }
}
