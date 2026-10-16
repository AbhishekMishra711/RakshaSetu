import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { THEME } from '../constants/hazards';
import { getIncidentHistory, fetchIncidentStatus } from '../services/api';

export default function IncidentHistoryView({ onRefreshRequest }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingId, setRefreshingId] = useState(null);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setLoading(true);
    const items = await getIncidentHistory();
    setHistory(items);
    setLoading(false);
  }

  async function handleRefreshIncident(id) {
    setRefreshingId(id);
    const updated = await fetchIncidentStatus(id);
    if (updated) {
      setHistory(prev =>
        prev.map(item => (item.id === id ? { ...item, status: updated.status, assignedUnit: updated.assignedUnit || item.assignedUnit } : item))
      );
    }
    setRefreshingId(null);
  }

  function getStatusStyle(status) {
    switch (status) {
      case 'RESOLVED':
        return { bg: '#F0FDF4', border: '#86EFAC', text: '#16A34A', label: 'RESOLVED & SAFE' };
      case 'EN_ROUTE':
        return { bg: '#EFF6FF', border: '#93C5FD', text: '#2563EB', label: 'UNIT DISPATCHED EN ROUTE' };
      case 'QUEUED_OFFLINE':
        return { bg: '#FFFBEB', border: '#FDE68A', text: '#D97706', label: 'QUEUED OFFLINE (PENDING UPLOAD)' };
      default:
        return { bg: '#FEF2F2', border: '#FECACA', text: '#DC2626', label: 'TRANSMITTED TO AUTHORITIES' };
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.headerBox}>
        <View>
          <Text style={styles.headerTitle}>SOS HELP & DISTRESS LOG</Text>
          <Text style={styles.headerSubtitle}>
            Real-time tracking of distress signals dispatched from this device
          </Text>
        </View>
        <TouchableOpacity style={styles.reloadBtn} onPress={loadHistory}>
          <Text style={styles.reloadBtnText}>REFRESH</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading incident ledger...</Text>
        </View>
      ) : history.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.shieldSymbol}>✓</Text>
          </View>
          <Text style={styles.emptyTitle}>NO DISTRESS SIGNALS RECORDED</Text>
          <Text style={styles.emptySub}>
            You have not sent any SOS distress signals yet. Your route telemetry and safety watchdog are active.
          </Text>
        </View>
      ) : (
        history.map((incident, idx) => {
          const statusConfig = getStatusStyle(incident.status);
          const dateStr = incident.timestamp
            ? new Date(incident.timestamp).toLocaleString()
            : 'Recent Incident';

          return (
            <View key={incident.id || idx} style={styles.incidentCard}>
              {/* Top Row: Ticket ID & Status Badge */}
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.ticketId}>{incident.id}</Text>
                  <Text style={styles.ticketDate}>{dateStr}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: statusConfig.bg, borderColor: statusConfig.border }
                  ]}
                >
                  <Text style={[styles.statusBadgeText, { color: statusConfig.text }]}>
                    {statusConfig.label}
                  </Text>
                </View>
              </View>

              {/* Description */}
              {incident.description ? (
                <View style={styles.descBox}>
                  <Text style={styles.descLabel}>REPORTED SITUATION:</Text>
                  <Text style={styles.descText}>{incident.description}</Text>
                </View>
              ) : null}

              {/* Responder Info */}
              <View style={styles.responderRow}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>ASSIGNED UNIT</Text>
                  <Text style={styles.metaValue}>
                    {incident.assignedUnit || 'Command Center Routing'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>DISPATCH TIER</Text>
                  <Text style={styles.metaValue}>
                    {incident.tier === 'TIER_1_IP' ? 'Tier 1 Direct Gateway' : 'Tier 2 Store & Forward'}
                  </Text>
                </View>
              </View>

              {/* GPS Coordinates & Refresh Button */}
              <View style={styles.cardFooter}>
                <Text style={styles.coordsText}>
                  {incident.coords?.latitude && incident.coords?.longitude
                    ? `GPS: ${incident.coords.latitude.toFixed(4)}° N, ${incident.coords.longitude.toFixed(4)}° E`
                    : 'GPS coordinates attached'}
                </Text>

                <TouchableOpacity
                  style={styles.refreshBtn}
                  disabled={refreshingId === incident.id}
                  onPress={() => handleRefreshIncident(incident.id)}
                >
                  {refreshingId === incident.id ? (
                    <ActivityIndicator size="small" color={THEME.primary} />
                  ) : (
                    <Text style={styles.refreshBtnText}>SYNC STATUS</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  reloadBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8
  },
  reloadBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.primary,
    letterSpacing: 0.5
  },
  loadingBox: {
    padding: 30,
    alignItems: 'center',
    gap: 10
  },
  loadingText: {
    fontSize: 11,
    color: THEME.textSecondary,
    fontWeight: '600'
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 24,
    alignItems: 'center',
    marginTop: 20
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  shieldSymbol: {
    fontSize: 22,
    fontWeight: '900',
    color: '#16A34A'
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.textPrimary,
    letterSpacing: 0.5,
    marginBottom: 6
  },
  emptySub: {
    fontSize: 11,
    color: THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 17
  },
  incidentCard: {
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
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderSubtle,
    paddingBottom: 10,
    marginBottom: 10
  },
  ticketId: {
    fontSize: 14,
    fontWeight: '900',
    color: THEME.textPrimary,
    fontFamily: 'monospace'
  },
  ticketDate: {
    fontSize: 10,
    color: THEME.textSecondary,
    fontWeight: '600',
    marginTop: 2
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3
  },
  descBox: {
    backgroundColor: '#F8F6F0',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.borderSubtle,
    marginBottom: 10
  },
  descLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.5,
    marginBottom: 3
  },
  descText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textPrimary
  },
  responderRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10
  },
  metaItem: {
    flex: 1,
    backgroundColor: '#FAFAF9',
    padding: 8,
    borderRadius: 8
  },
  metaLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: THEME.textTertiary,
    letterSpacing: 0.4
  },
  metaValue: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginTop: 2
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderSubtle
  },
  coordsText: {
    fontSize: 9.5,
    color: THEME.textSecondary,
    fontFamily: 'monospace'
  },
  refreshBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#F0F6FA',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D4E4F0'
  },
  refreshBtnText: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.primary
  }
});
