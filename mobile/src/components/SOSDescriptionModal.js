import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { THEME } from '../constants/hazards';

const QUICK_TAGS = [
  'Medical Trauma',
  'Fall / Fracture',
  'Lost Off-Trail',
  'Severe Weather / Cold',
  'Avalanche / Landslide'
];

export default function SOSDescriptionModal({
  visible,
  onDismiss,
  onConfirmDispatch,
  isDispatching
}) {
  const [description, setDescription] = useState('');
  const [selectedTag, setSelectedTag] = useState('');

  function handleTagSelect(tag) {
    if (selectedTag === tag) {
      setSelectedTag('');
    } else {
      setSelectedTag(tag);
      if (!description.includes(tag)) {
        setDescription(prev => (prev ? `${tag}. ${prev}` : tag));
      }
    }
  }

  function handleConfirm() {
    onConfirmDispatch(description.trim());
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.emergencyIconBadge}>
              <Text style={styles.emergencyBadgeSymbol}>!</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>EMERGENCY SOS CONFIRMED</Text>
              <Text style={styles.subtitle}>
                Search-and-Rescue dispatch armed. Provide optional details to assist responders.
              </Text>
            </View>
          </View>

          {/* Quick Issue Selector */}
          <Text style={styles.sectionLabel}>QUICK SITUATION TAG (OPTIONAL)</Text>
          <View style={styles.tagWrap}>
            {QUICK_TAGS.map(tag => (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.tagChip,
                  selectedTag === tag && styles.tagChipActive
                ]}
                onPress={() => handleTagSelect(tag)}
              >
                <Text
                  style={[
                    styles.tagText,
                    selectedTag === tag && styles.tagTextActive
                  ]}
                >
                  {tag}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Text Area */}
          <Text style={styles.sectionLabel}>SITUATION DETAILS (OPTIONAL)</Text>
          <TextInput
            style={styles.textInput}
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. 2 people stranded, mild hypothermia, near cliff ridge..."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
          />

          {/* Action Buttons */}
          <TouchableOpacity
            style={[styles.dispatchBtn, isDispatching && { opacity: 0.7 }]}
            disabled={isDispatching}
            onPress={handleConfirm}
          >
            {isDispatching ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.dispatchBtnText}>
                DISPATCH SOS ALERT NOW
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            disabled={isDispatching}
            onPress={onDismiss}
          >
            <Text style={styles.cancelBtnText}>CANCEL / FALSE ALARM</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderSubtle,
    paddingBottom: 14
  },
  emergencyIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FDF0EE',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center'
  },
  emergencyBadgeSymbol: {
    fontSize: 22,
    fontWeight: '900',
    color: '#BD4444'
  },
  title: {
    fontSize: 14,
    fontWeight: '900',
    color: '#BD4444',
    letterSpacing: 0.5
  },
  subtitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginTop: 2,
    lineHeight: 15
  },
  sectionLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 6
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10
  },
  tagChip: {
    backgroundColor: '#F8F6F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.borderSubtle
  },
  tagChipActive: {
    backgroundColor: '#BD4444',
    borderColor: '#BD4444'
  },
  tagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.textPrimary
  },
  tagTextActive: {
    color: '#FFFFFF'
  },
  textInput: {
    backgroundColor: '#F8F6F0',
    borderWidth: 1,
    borderColor: THEME.borderSubtle,
    borderRadius: 10,
    padding: 10,
    fontSize: 12,
    color: THEME.textPrimary,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 16
  },
  dispatchBtn: {
    backgroundColor: '#BD4444', // Pastel red
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#BD4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3
  },
  dispatchBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  cancelBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 6
  },
  cancelBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.textSecondary
  }
});
