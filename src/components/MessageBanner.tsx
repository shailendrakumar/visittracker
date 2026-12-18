import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';

type Variant = 'success' | 'error' | 'info';

type Props = {
  variant: Variant;
  message: string;
  onDismiss: () => void;
  visible: boolean;
};

const VARIANT_STYLES: Record<Variant, { bg: string; color: string; dot: string }> = {
  success: { bg: '#ECFDF5', color: '#10B981', dot: '#10B981' },
  error: { bg: '#FEF2F2', color: '#EF4444', dot: '#EF4444' },
  info: { bg: '#EFF6FF', color: '#2563EB', dot: '#2563EB' },
};

export function MessageBanner({ variant, message, onDismiss, visible }: Props) {
  if (!visible) return null;
  const style = VARIANT_STYLES[variant];

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.banner,
          { backgroundColor: style.bg, borderLeftWidth: 4, borderLeftColor: style.dot },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: style.dot }]} />
        <Text style={[styles.text, { color: style.color }]}>{message}</Text>
        <TouchableOpacity
          style={styles.dismiss}
          onPress={onDismiss}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Text style={styles.dismissText}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    elevation: 1,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  dismiss: {
    marginLeft: 10,
    padding: 4,
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
