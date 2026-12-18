import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from 'expo-vector-icons';
import type { RootStackParamList } from '../navigation/AppNavigator';

import { networkService } from '../services/NetworkService';
import { syncService } from '../services/SyncService';
import { visitRepository } from '../repositories/VisitRepository';
import { Visit } from '../models/Visit';
import { VisitCard } from '../components/VisitCard';
import { MessageBanner } from '../components/MessageBanner';
import { Colors } from '../constants/colors';

export default function TodayVisitsScreen({
  navigation,
}: {
  navigation: NativeStackScreenProps<RootStackParamList, 'Today'>['navigation'];
}) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{ variant: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [bannerVisible, setBannerVisible] = useState(false);
  const listenerRef = useRef<(() => void) | null>(null);

  const showMessage = useCallback((variant: 'success' | 'error' | 'info', text: string) => {
    setMessage({ variant, text });
    setBannerVisible(true);
  }, []);

  const dismissMessage = useCallback(() => setBannerVisible(false), []);

  const loadVisits = useCallback(() => {
    const todayVisits = visitRepository.getTodayVisits();
    setVisits(todayVisits);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVisits();
      return undefined;
    }, [loadVisits])
  );

  useEffect(() => {
    const init = async () => {
      setIsOnline(await networkService.isConnected());
    };
    init();

    listenerRef.current = networkService.addConnectivityListener((connected) => {
      setIsOnline(connected);
      if (connected) {
        handleRetrySync();
      }
    });
    return () => {
      listenerRef.current?.();
    };
  }, []);

  const totalVisits = visits.length;
  const syncedCount = visits.filter((v) => v.syncStatus === 'Synced').length;
  const pendingCount = visits.filter((v) => v.syncStatus === 'Pending').length;
  const failedCount = visits.filter((v) => v.syncStatus === 'Failed').length;

  const handleRetrySync = useCallback(async () => {
    setSyncing(true);
    dismissMessage();
    try {
      const result = await syncService.syncAllVisits();
      loadVisits();
      if (result.error) {
        showMessage('error', result.error);
      } else if (result.synced > 0 || result.failed > 0) {
        showMessage(
          'success',
          `Sync complete: ${result.synced} synced, ${result.failed} failed`
        );
      } else {
        showMessage('info', 'No visits need syncing');
      }
    } catch (error) {
      loadVisits();
      showMessage('error', 'Sync failed. Please try again.');
    } finally {
      setSyncing(false);
    }
  }, [dismissMessage, loadVisits, showMessage]);

  const handleAddVisit = () => {
    navigation.navigate('AddVisit');
  };

  const isConnected = isOnline ?? false;
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoiding}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.appTitle}>VisitTracker</Text>
            </View>
            <Text style={styles.subtitle}>Today's Visits</Text>
          </View>

          <View style={styles.connectivityRow}>
            <View style={[styles.connectivityDot, { backgroundColor: isConnected ? Colors.success : Colors.failed }]} />
            <Text style={styles.connectivityText}>
              {isConnected === null ? 'Checking connection…' : isConnected ? 'Online' : 'Offline'}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <StatBox label="Total" value={String(totalVisits)} color={Colors.textPrimary} />
            <StatBox label="Synced" value={String(syncedCount)} color={Colors.success} />
            <StatBox label="Pending" value={String(pendingCount)} color={Colors.pending} />
            <StatBox label="Failed" value={String(failedCount)} color={Colors.failed} />
          </View>

          <View style={styles.retryRow}>
            <TouchableOpacity
              style={[styles.retryButton, syncing && styles.retryButtonDisabled]}
              onPress={handleRetrySync}
              disabled={syncing}
            >
              <Feather name="rotate-cw" size={16} color={syncing ? Colors.textMuted : Colors.primary} />
              <Text style={[styles.retryText, syncing && styles.retryTextDisabled]}>
                {syncing ? 'Syncing…' : 'Retry Failed Sync'}
              </Text>
            </TouchableOpacity>
          </View>

          {visits.length === 0 ? (
            <EmptyState />
          ) : (
            <FlatList
              data={visits}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <VisitCard visit={item} />}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}

          <View style={styles.bottomSpacer} />
        </ScrollView>

        <TouchableOpacity
          style={styles.fab}
          onPress={handleAddVisit}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        >
          <Feather name="plus" size={24} color={Colors.textOnPrimary} />
        </TouchableOpacity>
      </KeyboardAvoidingView>

      <MessageBanner
        variant={message ? message.variant : 'info'}
        message={message ? message.text : ''}
        onDismiss={dismissMessage}
        visible={bannerVisible}
      />
    </SafeAreaView>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Feather name="clock" size={64} color={Colors.textMuted} />
      <Text style={styles.emptyTitle}>No visits today</Text>
      <Text style={styles.emptySubtitle}>
        Tap the + button below to record your first field visit.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 100,
  },
  header: {
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  connectivityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  connectivityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  connectivityText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    alignItems: 'center',
    elevation: 0.5,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  retryRow: {
    marginBottom: 12,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  retryButtonDisabled: {
    opacity: 0.55,
  },
  retryText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
    marginLeft: 6,
  },
  retryTextDisabled: {
    color: Colors.textMuted,
  },
  listContent: {
    paddingBottom: 16,
  },
  bottomSpacer: {
    height: 90,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
  },
});

