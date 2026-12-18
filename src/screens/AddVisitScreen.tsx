import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from 'expo-vector-icons';

import { networkService } from '../services/NetworkService';
import { syncService } from '../services/SyncService';
import { visitRepository } from '../repositories/VisitRepository';
import { VisitOutcome } from '../models/Visit';
import { OutcomeSelector } from '../components/OutcomeSelector';
import { MessageBanner } from '../components/MessageBanner';
import { Colors } from '../constants/colors';

export default function AddVisitScreen() {
  const navigation = useNavigation();
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);
  const [bannerVisible, setBannerVisible] = useState(false);

  const showMessage = useCallback((variant: 'success' | 'error', text: string) => {
    setMessage({ variant, text });
    setBannerVisible(true);
  }, []);

  const dismissMessage = useCallback(() => setBannerVisible(false), []);

  const handleSave = useCallback(async () => {
    if (!shopName.trim()) {
      showMessage('error', 'Please enter a shop name');
      return;
    }
    if (!outcome) {
      showMessage('error', 'Please select a visit outcome');
      return;
    }

    setSaving(true);
    dismissMessage();
    try {
      visitRepository.saveVisit({
        shopName: shopName.trim(),
        outcome,
        notes: notes.trim(),
      });

      const connected = await networkService.isConnected();
      if (connected) {
        await syncService.syncAllVisits();
      }

      showMessage('success', 'Visit saved');
      setTimeout(() => navigation.goBack(), 800);
    } catch (error) {
      setSaving(false);
      showMessage('error', 'Failed to save visit. Please try again.');
    } finally {
      if (!saving) setSaving(false);
    }
  }, [shopName, outcome, notes, dismissMessage, showMessage, navigation]);
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoiding}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Feather name="arrow-left" size={20} color={Colors.primary} style={styles.backIcon} />
            <Text style={styles.screenTitle}>New Visit</Text>
          </View>

          <Text style={styles.fieldLabel}>Shop Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Corner Grocery"
            value={shopName}
            onChangeText={setShopName}
            autoCapitalize="words"
            returnKeyType="next"
          />

          <Text style={styles.fieldLabel}>Visit Outcome</Text>
          <OutcomeSelector value={outcome} onChange={setOutcome} />

          <Text style={styles.fieldLabel}>Notes (optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Add details about the visit…"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
          />

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Feather name="save" size={20} color={Colors.textOnPrimary} style={{ marginRight: 8 }} />
            <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save Visit'}</Text>
          </TouchableOpacity>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>

      <MessageBanner
        variant={message ? message.variant : 'error'}
        message={message ? message.text : ''}
        onDismiss={dismissMessage}
        visible={bannerVisible}
      />
    </SafeAreaView>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  backIcon: {
    marginRight: 10,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  notesInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
    textAlignVertical: 'top',
    minHeight: 100,
    marginBottom: 2,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    marginTop: 6,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: Colors.textOnPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});

