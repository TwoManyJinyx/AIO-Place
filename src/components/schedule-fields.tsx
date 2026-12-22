import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { palette, useThemedStyles } from '@/components/app-ui';

export function isValidScheduleDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function getScheduleTimeParts(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return { hour: '09', minute: '00', period: 'AM' as const };
  const [hours, minutes] = value.split(':').map(Number);
  return {
    hour: String(hours % 12 || 12).padStart(2, '0'),
    minute: String(minutes).padStart(2, '0'),
    period: hours >= 12 ? 'PM' as const : 'AM' as const,
  };
}

export function toStoredScheduleTime(hourText: string, minuteText: string, period: 'AM' | 'PM') {
  if (!/^\d{1,2}$/.test(hourText) || !/^\d{1,2}$/.test(minuteText)) return null;
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  const hours24 = (hour % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hours24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function displayScheduleTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ScheduleDateTimeFields({
  date,
  hour,
  minute,
  period,
  onDateChange,
  onHourChange,
  onMinuteChange,
  onPeriodChange,
}: {
  date: string;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
  onDateChange: (value: string) => void;
  onHourChange: (value: string) => void;
  onMinuteChange: (value: string) => void;
  onPeriodChange: (value: 'AM' | 'PM') => void;
}) {
  const styles = useThemedStyles(baseStyles);
  return (
    <>
      <Text style={styles.fieldLabel}>Date <Text style={styles.optional}>(YYYY-MM-DD)</Text></Text>
      <TextInput
        accessibilityLabel="Schedule date"
        value={date}
        onChangeText={onDateChange}
        placeholder="2026-12-31"
        style={styles.input}
      />
      <Text style={styles.fieldLabel}>Time</Text>
      <View style={styles.timePicker}>
        <View style={styles.timePart}>
          <Text style={styles.timePartLabel}>Hour</Text>
          <TextInput
            accessibilityLabel="Hour"
            value={hour}
            onChangeText={(value) => {
              onHourChange(value);
            }}
            placeholder="09"
            keyboardType="number-pad"
            maxLength={2}
            style={styles.timeInput}
          />
        </View>
        <Text style={styles.timeColon}>:</Text>
        <View style={styles.timePart}>
          <Text style={styles.timePartLabel}>Minute</Text>
          <TextInput
            accessibilityLabel="Minute"
            value={minute}
            onChangeText={(value) => {
              onMinuteChange(value);
            }}
            placeholder="00"
            keyboardType="number-pad"
            maxLength={2}
            style={styles.timeInput}
          />
        </View>
        <View style={styles.periodChoices}>
          {(['AM', 'PM'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={value}
              accessibilityState={{ selected: period === value }}
              onPress={() => {
                onPeriodChange(value);
              }}
              style={[styles.periodChoice, period === value && styles.periodChoiceSelected]}>
              <Text style={[styles.periodText, period === value && styles.periodTextSelected]}>{value}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  fieldLabel: { color: palette.ink, fontSize: 12, fontWeight: '700', marginTop: 2 },
  optional: { color: palette.muted, fontWeight: '400' },
  input: { height: 44, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 11, paddingHorizontal: 13, color: palette.ink, fontSize: 14 },
  timePicker: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  timePart: { gap: 5 },
  timePartLabel: { color: palette.muted, fontSize: 9, fontWeight: '700' },
  timeInput: { width: 58, height: 42, borderWidth: 1, borderColor: palette.line, backgroundColor: '#FBFCFA', borderRadius: 10, textAlign: 'center', color: palette.ink, fontSize: 17, fontWeight: '700', padding: 0 },
  timeColon: { color: palette.ink, fontSize: 20, fontWeight: '700', marginBottom: 9 },
  periodChoices: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 3, borderRadius: 10, backgroundColor: '#F1F4F1', marginLeft: 2 },
  periodChoice: { minWidth: 43, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  periodChoiceSelected: { backgroundColor: palette.green },
  periodText: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  periodTextSelected: { color: palette.white },
});
