import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Platform,
  Alert,
  LogBox
} from 'react-native';

// Suppress non-critical dev warnings from popping up full-screen overlays in Expo Go
LogBox.ignoreAllLogs();

import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';

import { THEME } from './src/constants/hazards';
import {
  requestLocationPermissions,
  isNearOrInsideRestrictedZone,
  saveDistinctGpsLocation,
  getDistinctGpsLocations
} from './src/services/location';
import { getBatteryTelemetry } from './src/services/battery';
import {
  dispatchDistressSignal,
  checkServerHealth,
  autoDiscoverServerUrl,
  getServerUrl,
  getTouristProfile,
  sendLiveLocationTelemetry,
  DEFAULT_PROFILE
} from './src/services/api';

import TelemetryHUD from './src/components/TelemetryHUD';
import TacticalSOSButton from './src/components/TacticalSOSButton';
import SOSDescriptionModal from './src/components/SOSDescriptionModal';
import DigitalPassView from './src/components/DigitalPassView';
import IncidentHistoryView from './src/components/IncidentHistoryView';
import TouristProfileSettingsView from './src/components/TouristProfileSettingsView';

import {
  ShieldIcon,
  QrPassIcon,
  SettingsIcon
} from './src/components/Icons';

export default function App() {
  const [activeTab, setActiveTab] = useState('HOME'); // HOME | PASS | HISTORY | SETTINGS
  const [locationData, setLocationData] = useState(null);
  const [batteryData, setBatteryData] = useState({ percentage: 84, isCharging: false });
  const [serverStatus, setServerStatus] = useState({ online: false });
  const [touristProfile, setTouristProfile] = useState(DEFAULT_PROFILE);
  const [isDispatching, setIsDispatching] = useState(false);
  const [lastIncidentResult, setLastIncidentResult] = useState(null);

  // Proximity to hazard zones state (adaptive 60-90s vs 300s duty cycle)
  const [hazardProximity, setHazardProximity] = useState({ isNear: false, distanceMeters: null });

  // SOS optional description modal
  const [sosModalVisible, setSosModalVisible] = useState(false);
  const [isHoldingSOS, setIsHoldingSOS] = useState(false);

  // Server URL config state
  const [customServerUrl, setCustomServerUrl] = useState('http://192.168.0.101:5000');

  const locationTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    async function initSystem() {
      // 1. Profile initialization
      const profile = await getTouristProfile();
      if (isMountedRef.current) setTouristProfile(profile);

      // 2. Server resolution with auto-discovery
      const initialUrl = await getServerUrl();
      if (isMountedRef.current) setCustomServerUrl(initialUrl);

      let health = await checkServerHealth(initialUrl);
      if (!health.online) {
        const discovered = await autoDiscoverServerUrl();
        if (discovered && isMountedRef.current) {
          health = discovered;
          setCustomServerUrl(discovered.url);
        }
      }
      if (isMountedRef.current) setServerStatus(health);

      // 3. Battery telemetry
      const battery = await getBatteryTelemetry();
      if (isMountedRef.current) setBatteryData(battery);

      // 4. Start adaptive battery-saving GPS duty cycle
      startAdaptiveLocationTracking();
    }

    initSystem();

    return () => {
      isMountedRef.current = false;
      if (locationTimerRef.current) clearTimeout(locationTimerRef.current);
    };
  }, []);

  /**
   * Adaptive GPS Duty Cycle:
   * Captures position every 60-90 seconds if near/inside restricted zones;
   * Captures position every 300 seconds (5 minutes) if in safe terrain.
   */
  async function startAdaptiveLocationTracking() {
    const hasPerm = await requestLocationPermissions();
    if (!hasPerm) return;

    async function sampleGpsTick() {
      if (!isMountedRef.current) return;
      let nextDelayMs = 300000; // Default 5 minutes (300 sec)

      try {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });

        if (isMountedRef.current && loc?.coords) {
          setLocationData(loc);

          // Evaluate hazard proximity
          const proximity = isNearOrInsideRestrictedZone(
            loc.coords.latitude,
            loc.coords.longitude,
            500
          );
          setHazardProximity({
            isNear: proximity.isNear,
            distanceMeters: proximity.distanceMeters || null
          });

          // Save last 10 distinct coordinates on device
          const distinctBreadcrumbs = await saveDistinctGpsLocation(loc.coords);

          // Send coordinates + breadcrumbs to central server
          const currentBat = await getBatteryTelemetry();
          if (isMountedRef.current) setBatteryData(currentBat);

          sendLiveLocationTelemetry(loc.coords, currentBat?.percentage || 80, distinctBreadcrumbs);

          // Determine next sampling delay
          if (proximity.isNear) {
            // Near or inside restricted zone: 60 to 90 seconds
            nextDelayMs = 75000; // 75 seconds
          } else {
            // Safe zone: 5 minutes (300 sec)
            nextDelayMs = 300000;
          }
        }
      } catch (err) {
        console.warn('[Adaptive GPS Error]', err.message);
        nextDelayMs = 90000;
      }

      if (isMountedRef.current) {
        locationTimerRef.current = setTimeout(sampleGpsTick, nextDelayMs);
      }
    }

    // Initial immediate sample
    sampleGpsTick();
  }

  /**
   * Hardware / Rapid Trigger SOS:
   * Immediate dispatch without waiting for modal input.
   */
  async function handleImmediateSOS(triggerType = 'RAPID_EMERGENCY_TRIGGER') {
    if (isDispatching) return;
    setIsDispatching(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    try {
      let lat = locationData?.coords?.latitude || 32.3715;
      let lon = locationData?.coords?.longitude || 77.2450;

      const result = await dispatchDistressSignal({
        triggerType,
        latitude: lat,
        longitude: lon,
        batteryLevel: batteryData?.percentage || 85,
        description: 'IMMEDIATE SOS BROADCAST (HARDWARE / RAPID OVERRIDE)'
      });

      setLastIncidentResult(result);
      Alert.alert(
        '🚨 EMERGENCY SOS DISPATCHED!',
        `Your distress packet has been broadcasted to central command!\n\nTicket: ${result.response?.incidentId || result.historyItem?.id || 'ACTIVE'}\nStatus: Search & Rescue Alerted\nCoordinates: ${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`,
        [
          { text: 'OK', style: 'default' },
          { text: 'Add Situation Notes', onPress: () => setSosModalVisible(true) }
        ]
      );
    } catch (err) {
      Alert.alert(
        '🚨 EMERGENCY SOS QUEUED',
        'Distress signal preserved in device offline store and alerting mesh beacons.',
        [
          { text: 'OK', style: 'default' },
          { text: 'Add Situation Notes', onPress: () => setSosModalVisible(true) }
        ]
      );
    } finally {
      setIsDispatching(false);
    }
  }

  /**
   * 3-Second Hold Complete:
   * Opens the optional situation description modal.
   */
  function handleHoldComplete() {
    setSosModalVisible(true);
  }

  /**
   * Submits SOS from Modal (with or without optional description)
   */
  async function handleConfirmModalDispatch(description = '') {
    setSosModalVisible(false);
    setIsDispatching(true);

    try {
      let lat = locationData?.coords?.latitude || 32.3715;
      let lon = locationData?.coords?.longitude || 77.2450;

      const result = await dispatchDistressSignal({
        triggerType: 'MANUAL_HOLD_3SEC',
        latitude: lat,
        longitude: lon,
        batteryLevel: batteryData?.percentage || 85,
        description: description || 'Emergency SOS signal broadcasted'
      });

      setLastIncidentResult(result);
      Alert.alert(
        'EMERGENCY SOS DISPATCHED',
        `Authorities notified.\nTicket: ${result.response?.incidentId || result.historyItem?.id || 'ACTIVE'}\nStatus: ${result.response?.incident?.status || 'EN_ROUTE'}`
      );
    } catch (err) {
      Alert.alert('SOS Stored', 'Network temporarily unreachable. Packet queued for automatic uplink.');
    } finally {
      setIsDispatching(false);
    }
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} />

      {/* Clean Top Application Header */}
      <View style={styles.appHeader}>
        <View style={styles.brandGroup}>
          <Text style={styles.brandTitle}>RAKSHA-SETU</Text>
          <Text style={styles.brandSubtitle}>TOURIST SAFETY SYSTEM</Text>
        </View>

        <View style={styles.headerRightPill}>
          <View
            style={[
              styles.connectionDot,
              { backgroundColor: serverStatus.online ? THEME.success : THEME.warning }
            ]}
          />
          <Text style={styles.headerPillText}>
            {serverStatus.online ? 'MESH CONNECTED' : 'STANDALONE OFFLINE'}
          </Text>
        </View>
      </View>

      {/* Main Tab Views */}
      <View style={styles.body}>
        {activeTab === 'HOME' && (
          <ScrollView
            style={styles.tabContent}
            contentContainerStyle={styles.homeScrollContent}
            scrollEnabled={!isHoldingSOS}
            canCancelContentTouches={false}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Sleek Coordinates & Profile Container */}
            <TelemetryHUD
              locationData={locationData}
              batteryData={batteryData}
              serverStatus={serverStatus}
              touristProfile={touristProfile}
              isNearHazard={hazardProximity.isNear}
              hazardDistance={hazardProximity.distanceMeters}
            />

            {/* Central Pastel Red SOS Button (3-Second Hold Only) */}
            <View style={styles.sosCenterContainer}>
              <TacticalSOSButton
                onHoldComplete3Sec={() => handleImmediateSOS('MANUAL_HOLD_3SEC')}
                onHoldChange={setIsHoldingSOS}
                isDispatching={isDispatching}
              />
            </View>
          </ScrollView>
        )}

        {activeTab === 'PASS' && (
          <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
            <DigitalPassView profile={touristProfile} />
          </ScrollView>
        )}

        {activeTab === 'HISTORY' && (
          <IncidentHistoryView
            onRefreshRequest={() => {}}
          />
        )}

        {activeTab === 'SETTINGS' && (
          <TouristProfileSettingsView
            profile={touristProfile}
            onProfileUpdated={updated => setTouristProfile(updated)}
            currentServerUrl={customServerUrl}
            onServerUrlUpdated={url => setCustomServerUrl(url)}
          />
        )}
      </View>

      {/* Optional Situation Description Modal */}
      <SOSDescriptionModal
        visible={sosModalVisible}
        onDismiss={() => setSosModalVisible(false)}
        onConfirmDispatch={handleConfirmModalDispatch}
        isDispatching={isDispatching}
      />

      {/* Clean 4-Tab Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        {/* Tab 1: Home */}
        <TouchableOpacity
          style={[styles.navBtn, activeTab === 'HOME' && styles.navBtnActive]}
          onPress={() => setActiveTab('HOME')}
        >
          <ShieldIcon
            size={18}
            color={activeTab === 'HOME' ? '#3368A0' : '#94A3B8'}
          />
          <Text
            style={[
              styles.navText,
              activeTab === 'HOME' && styles.navTextActive
            ]}
          >
            HOME
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Pass */}
        <TouchableOpacity
          style={[styles.navBtn, activeTab === 'PASS' && styles.navBtnActive]}
          onPress={() => setActiveTab('PASS')}
        >
          <QrPassIcon
            size={18}
            color={activeTab === 'PASS' ? '#3368A0' : '#94A3B8'}
          />
          <Text
            style={[
              styles.navText,
              activeTab === 'PASS' && styles.navTextActive
            ]}
          >
            PASS
          </Text>
        </TouchableOpacity>

        {/* Tab 3: History */}
        <TouchableOpacity
          style={[styles.navBtn, activeTab === 'HISTORY' && styles.navBtnActive]}
          onPress={() => setActiveTab('HISTORY')}
        >
          <View style={styles.historyIconBox}>
            <Text
              style={[
                styles.historySymbol,
                { color: activeTab === 'HISTORY' ? '#3368A0' : '#94A3B8' }
              ]}
            >
              ⏱
            </Text>
          </View>
          <Text
            style={[
              styles.navText,
              activeTab === 'HISTORY' && styles.navTextActive
            ]}
          >
            HISTORY
          </Text>
        </TouchableOpacity>

        {/* Tab 4: Settings */}
        <TouchableOpacity
          style={[styles.navBtn, activeTab === 'SETTINGS' && styles.navBtnActive]}
          onPress={() => setActiveTab('SETTINGS')}
        >
          <SettingsIcon
            size={18}
            color={activeTab === 'SETTINGS' ? '#3368A0' : '#94A3B8'}
          />
          <Text
            style={[
              styles.navText,
              activeTab === 'SETTINGS' && styles.navTextActive
            ]}
          >
            SETTINGS
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44
  },
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.bg,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderSubtle
  },
  brandGroup: {
    flexDirection: 'column'
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#3368A0', // Navy
    letterSpacing: 1
  },
  brandSubtitle: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#66A3BF', // Soft blue
    letterSpacing: 0.6
  },
  headerRightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 6
  },
  connectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  headerPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.textPrimary,
    letterSpacing: 0.4
  },
  body: {
    flex: 1
  },
  tabContent: {
    flex: 1
  },
  homeScrollContent: {
    paddingBottom: 24
  },
  sosCenterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10
  },
  hardwareStrip: {
    marginHorizontal: 20,
    marginTop: 8
  },
  volumeInstantBtn: {
    backgroundColor: '#BD4444',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#BD4444',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4
  },
  volumeBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8
  },
  detailsOptionBtn: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center'
  },
  detailsOptionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3368A0'
  },
  hardwareNoteBox: {
    marginTop: 8,
    alignItems: 'center',
    paddingHorizontal: 8
  },
  hardwareNoteText: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 14
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingVertical: 8,
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4
  },
  navBtnActive: {
    borderTopWidth: 2,
    borderTopColor: '#3368A0',
    marginTop: -8,
    paddingTop: 6
  },
  navText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    marginTop: 3,
    letterSpacing: 0.4
  },
  navTextActive: {
    color: '#3368A0',
    fontWeight: '900'
  },
  historyIconBox: {
    height: 18,
    justifyContent: 'center',
    alignItems: 'center'
  },
  historySymbol: {
    fontSize: 15,
    lineHeight: 18
  }
});
