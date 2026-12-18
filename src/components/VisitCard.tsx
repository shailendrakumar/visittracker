import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Visit, SYNC_STATUS_COLORS } from '../models/Visit';
import { Colors } from '../constants/colors';

type Props = {
  visit: Visit;
  onPress?: () => void;
};

export function VisitCard({ visit, onPress }: Props) {
  const syncColor = SYNC_STATUS_COLORS[visit.syncStatus];
  const statusLabel = visit.syncStatus === 'Synced' ? 'Synced' : visit.syncStatus === 'Pending' ? 'Pending' : 'Failed';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.95}>
      <View style={styles.row}>
        <View style={styles.body}>
          <Text style={styles.shopName}>{visit.shopName}</Text>
          <Text style={styles.meta}>
            {visit.outcome} &bull; {formatVisitTime(visit.createdAt)}
          </Text>
          {visit.notes && (
            <Text style={styles.note}>{visit.notes}</Text>
          )}
        </View>
        <View style={styles.status}>
          <View style={[styles.statusDot, { backgroundColor: syncColor }]} />
          <Text style={[styles.statusText, { color: syncColor }]}>{statusLabel}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function formatVisitTime(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  body: {
    flex: 1,
    marginRight: 10,
  },
  shopName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  meta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  note: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  status: {
    alignItems: 'flex-end',
    minWidth: 70,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
