import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { THEME } from '../constants/hazards';
import { saveTouristProfile, setServerUrl, checkServerHealth } from '../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function TouristProfileSettingsView({
  profile,
  onProfileUpdated,
  currentServerUrl,
  onServerUrlUpdated
}) {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [age, setAge] = useState(String(profile?.age || '24'));
  const [bloodGroup, setBloodGroup] = useState(profile?.bloodGroup || 'O+');
  const [phone1, setPhone1] = useState(profile?.emergencyContact1 || profile?.emergencyPhone1 || '');
  const [phone2, setPhone2] = useState(profile?.emergencyContact2 || '');
  const [guideName, setGuideName] = useState(profile?.guideName || '');
  const [medicalConditions, setMedicalConditions] = useState(profile?.medicalConditions || '');
  const [serverUrlInput, setServerUrlInput] = useState(currentServerUrl || 'http://10.10.0.229:5000');

  const [saving, setSaving] = useState(false);
  const [testingPing, setTestingPing] = useState(false);
  const [pingResult, setPingResult] = useState(null);

  async function handleSave() {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full legal name.');
      return;
    }

    setSaving(true);
    const updated = {
      ...profile,
      fullName: fullName.trim(),
      age: age.trim() || '24',
      bloodGroup: bloodGroup.trim(),
      emergencyContact1: phone1.trim(),
      emergencyPhone1: phone1.trim(),
      emergencyContact2: phone2.trim(),
      guideName: guideName.trim(),
      medicalConditions: medicalConditions.trim() || 'None Declared'
    };

    await saveTouristProfile(updated);
    if (serverUrlInput.trim() !== currentServerUrl) {
      await setServerUrl(serverUrlInput.trim());
      onServerUrlUpdated(serverUrlInput.trim());
    }

    setSaving(false);
    onProfileUpdated(updated);
    Alert.alert('Profile Saved', 'Your tourist identity and emergency details have been updated.');
  }

  async function handleTestConnection() {
    setTestingPing(true);
    setPingResult(null);
    const result = await checkServerHealth(serverUrlInput.trim());
    setTestingPing(false);
    if (result.online) {
      setPingResult({ success: true, text: `Connected! ${result.data?.system || 'Gateway Online'}` });
    } else {
      setPingResult({ success: false, text: `Unreachable: ${result.error || 'Check Wi-Fi / IP'}` });
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBox}>
        <Text style={styles.headerTitle}>TOURIST PROFILE & SETTINGS</Text>
        <Text style={styles.headerSubtitle}>
          These details are attached to your verifiable emergency QR pass & SOS alerts
        </Text>
      </View>

      {/* Identity Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionHeading}>PERSONAL IDENTIFICATION</Text>

        <Text style={styles.fieldLabel}>FULL NAME *</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="e.g. Arjun Verma"
          placeholderTextColor="#94A3B8"
        />

        <View style={styles.rowTwo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>AGE</Text>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              keyboardType="numeric"
              placeholder="e.g. 28"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <View style={{ flex: 1.5 }}>
            <Text style={styles.fieldLabel}>BLOOD GROUP</Text>
            <View style={styles.bloodRow}>
              {BLOOD_GROUPS.slice(0, 4).map(bg => (
                <TouchableOpacity
                  key={bg}
                  style={[styles.bloodChip, bloodGroup === bg && styles.bloodChipActive]}
                  onPress={() => setBloodGroup(bg)}
                >
                  <Text style={[styles.bloodChipText, bloodGroup === bg && styles.bloodChipTextActive]}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.bloodRow, { marginTop: 4 }]}>
              {BLOOD_GROUPS.slice(4).map(bg => (
                <TouchableOpacity
                  key={bg}
                  style={[styles.bloodChip, bloodGroup === bg && styles.bloodChipActive]}
                  onPress={() => setBloodGroup(bg)}
                >
                  <Text style={[styles.bloodChipText, bloodGroup === bg && styles.bloodChipTextActive]}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Emergency Contacts Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionHeading}>EMERGENCY CONTACTS</Text>

        <Text style={styles.fieldLabel}>PRIMARY EMERGENCY PHONE *</Text>
        <TextInput
          style={styles.input}
          value={phone1}
          onChangeText={setPhone1}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          placeholderTextColor="#94A3B8"
        />

        <Text style={styles.fieldLabel}>SECONDARY / FAMILY PHONE</Text>
        <TextInput
          style={styles.input}
          value={phone2}
          onChangeText={setPhone2}
          keyboardType="phone-pad"
          placeholder="+91 91234 56789"
          placeholderTextColor="#94A3B8"
        />

        <Text style={styles.fieldLabel}>REGISTERED GUIDE / RANGER CONTACT</Text>
        <TextInput
          style={styles.input}
          value={guideName}
          onChangeText={setGuideName}
          placeholder="e.g. Sonam Norbu (+91 98220 01122)"
          placeholderTextColor="#94A3B8"
        />
      </View>

      {/* Medical Notes */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionHeading}>MEDICAL INFORMATION</Text>

        <Text style={styles.fieldLabel}>PRE-EXISTING CONDITIONS / ALLERGIES</Text>
        <TextInput
          style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
          value={medicalConditions}
          onChangeText={setMedicalConditions}
          multiline
          placeholder="e.g. Mild Asthma (Carrying Inhaler) / Penicillin Allergy"
          placeholderTextColor="#94A3B8"
        />
      </View>

      {/* Central Command Gateway URL */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionHeading}>COMMAND GATEWAY CONNECTION</Text>
        <Text style={styles.fieldLabel}>SERVER / PC IP URL</Text>
        <View style={styles.gatewayRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            value={serverUrlInput}
            onChangeText={setServerUrlInput}
            autoCapitalize="none"
            placeholder="http://192.168.1.5:5000"
            placeholderTextColor="#94A3B8"
          />
          <TouchableOpacity
            style={styles.pingBtn}
            disabled={testingPing}
            onPress={handleTestConnection}
          >
            {testingPing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.pingBtnText}>TEST</Text>
            )}
          </TouchableOpacity>
        </View>

        {pingResult ? (
          <Text
            style={[
              styles.pingResultText,
              { color: pingResult.success ? '#16A34A' : '#DC2626' }
            ]}
          >
            {pingResult.text}
          </Text>
        ) : null}
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.7 }]}
        disabled={saving}
        onPress={handleSave}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.saveBtnText}>SAVE PROFILE & UPDATE PASS</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg
  },
  content: {
    padding: 16,
    paddingBottom: 40
  },
  headerBox: {
    marginBottom: 14
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.6
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginTop: 2
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.primary,
    letterSpacing: 0.6,
    marginBottom: 10
  },
  fieldLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.4,
    marginBottom: 4,
    marginTop: 6
  },
  input: {
    backgroundColor: '#F8F6F0',
    borderWidth: 1,
    borderColor: THEME.borderSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12.5,
    color: THEME.textPrimary,
    fontWeight: '600',
    marginBottom: 6
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10
  },
  bloodRow: {
    flexDirection: 'row',
    gap: 4
  },
  bloodChip: {
    flex: 1,
    backgroundColor: '#F8F6F0',
    borderWidth: 1,
    borderColor: THEME.borderSubtle,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center'
  },
  bloodChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary
  },
  bloodChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.textSecondary
  },
  bloodChipTextActive: {
    color: '#FFFFFF'
  },
  gatewayRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center'
  },
  pingBtn: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8
  },
  pingBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4
  },
  pingResultText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6
  },
  saveBtn: {
    backgroundColor: '#3368A0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#3368A0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8
  }
});
