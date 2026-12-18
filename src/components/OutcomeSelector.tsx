import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { VisitOutcome, VISIT_OUTCOMES } from '../models/Visit';
import { Colors } from '../constants/colors';

type Props = {
  value: VisitOutcome | null;
  onChange: (outcome: VisitOutcome) => void;
};

export function OutcomeSelector({ value, onChange }: Props) {
  return (
    <View style={styles.container}>
      {VISIT_OUTCOMES.map((outcome) => (
        <TouchableOpacity
          key={outcome}
          style={[styles.button, outcome === value && styles.selectedButton]}
          onPress={() => onChange(outcome)}
        >
          <Text style={[styles.text, outcome === value && styles.selectedText]}>
            {outcome}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  selectedButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  text: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  selectedText: {
    color: Colors.textOnPrimary,
    fontWeight: '700',
  },
});
