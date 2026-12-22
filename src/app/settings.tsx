import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DashboardSection, useAppData } from '@/components/app-data';
import { ThemePreset, themePalettes } from '@/components/app-theme';
import { Card, Page, PageHeader, palette, useThemedStyles } from '@/components/app-ui';

const sectionDetails: Record<DashboardSection, { title: string; description: string }> = {
  stats: { title: 'Daily stats', description: 'Savings, calendar, and open tasks.' },
  pinnedFund: { title: 'Pinned fund', description: 'Progress toward your selected goal.' },
  agenda: { title: 'Today’s plan', description: 'Your scheduled items for today.' },
  funds: { title: 'Your funds', description: 'A quick look at your savings goals.' },
  tasks: { title: 'Task lists', description: 'Open and completed task progress.' },
  notes: { title: 'Notes', description: 'Your most recently edited notes.' },
};

const themeDetails: { id: ThemePreset; name: string; description: string }[] = [
  { id: 'light', name: 'Light', description: 'The original bright palette.' },
  { id: 'soft-dark', name: 'Soft dark', description: 'A muted, easier-on-the-eyes palette.' },
  { id: 'dark', name: 'Dark', description: 'A deeper dark palette.' },
];

export default function SettingsScreen() {
  const {
    theme,
    setTheme,
    dashboardLayout,
    setDashboardLayout,
    dashboardOrder,
    hiddenDashboardSections,
    moveDashboardSection,
    toggleDashboardSection,
  } = useAppData();
  const styles = useThemedStyles(baseStyles);

  return (
    <Page>
      <PageHeader eyebrow="PREFERENCES" title="Settings" subtitle="Shape your dashboard and choose a comfortable look." />

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Dashboard layout</Text>
            <Text style={styles.sectionHint}>Choose how much detail to show.</Text>
          </View>
        </View>
        <View style={styles.optionRow}>
          {([
            ['detailed', 'Detailed', 'Current card layout'],
            ['compact', 'Compact grid', 'Smaller, denser cards'],
          ] as const).map(([value, label, hint]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: dashboardLayout === value }}
              onPress={() => setDashboardLayout(value)}
              style={[styles.layoutOption, dashboardLayout === value && styles.selectedOption]}>
              <Text style={[styles.optionTitle, dashboardLayout === value && styles.selectedText]}>{label}</Text>
              <Text style={styles.optionHint}>{hint}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Dashboard sections</Text>
            <Text style={styles.sectionHint}>Hide sections or move them up and down.</Text>
          </View>
        </View>
        <View style={styles.sectionList}>
          {dashboardOrder.map((section, index) => (
            <View key={section} style={styles.sectionRow}>
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel={`Show ${sectionDetails[section].title}`}
                accessibilityState={{ checked: !hiddenDashboardSections.includes(section) }}
                onPress={() => toggleDashboardSection(section)}
                style={[styles.visibilityToggle, !hiddenDashboardSections.includes(section) && styles.visibilityToggleOn]}>
                <View style={[styles.toggleKnob, !hiddenDashboardSections.includes(section) && styles.toggleKnobOn]} />
              </Pressable>
              <View style={styles.sectionCopy}>
                <Text style={styles.optionTitle}>{sectionDetails[section].title}</Text>
                <Text style={styles.optionHint}>{sectionDetails[section].description}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${sectionDetails[section].title} up`}
                disabled={index === 0}
                onPress={() => moveDashboardSection(section, 'up')}
                style={[styles.orderButton, index === 0 && styles.disabledButton]}>
                <SymbolView name={{ ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' }} tintColor={palette.muted} size={18} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${sectionDetails[section].title} down`}
                disabled={index === dashboardOrder.length - 1}
                onPress={() => moveDashboardSection(section, 'down')}
                style={[styles.orderButton, index === dashboardOrder.length - 1 && styles.disabledButton]}>
                <SymbolView name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }} tintColor={palette.muted} size={18} />
              </Pressable>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Appearance</Text>
            <Text style={styles.sectionHint}>Applied across the app and saved on this device.</Text>
          </View>
        </View>
        <View style={styles.themeList}>
          {themeDetails.map((option) => {
            const colors = themePalettes[option.id];
            const selected = theme === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setTheme(option.id)}
                style={[styles.themeOption, selected && styles.selectedOption]}>
                <View style={[styles.themeSwatch, { backgroundColor: colors.paper, borderColor: colors.line }]}>
                  <View style={[styles.swatchCard, { backgroundColor: option.id === 'light' ? '#FFFFFF' : option.id === 'soft-dark' ? '#26312B' : '#1C201F' }]} />
                  <View style={[styles.swatchAccent, { backgroundColor: colors.green }]} />
                </View>
                <View style={styles.sectionCopy}>
                  <Text style={[styles.optionTitle, selected && styles.selectedText]}>{option.name}</Text>
                  <Text style={styles.optionHint}>{option.description}</Text>
                </View>
                {selected ? <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor={palette.green} size={20} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.alarmCard}>
        <View style={styles.alarmIcon}>
          <SymbolView name={{ ios: 'alarm.fill', android: 'alarm', web: 'alarm' }} tintColor={palette.green} size={19} />
        </View>
        <View style={styles.alarmCopy}>
          <Text style={styles.sectionTitle}>Schedule alarms</Text>
          <Text style={styles.sectionHint}>On Android, alarms keep sounding until you stop them from the alarm screen or notification. Exact-alarm and notification access must be allowed in system settings.</Text>
        </View>
      </Card>
    </Page>
  );
}

const baseStyles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  sectionTitle: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  sectionHint: { color: palette.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  layoutOption: { flex: 1, flexBasis: 150, minHeight: 76, justifyContent: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: palette.line, borderRadius: 11, backgroundColor: '#FBFCFA' },
  selectedOption: { borderColor: palette.green, backgroundColor: palette.paleGreen },
  optionTitle: { color: palette.ink, fontSize: 12, fontWeight: '700' },
  selectedText: { color: palette.green },
  optionHint: { color: palette.muted, fontSize: 10, lineHeight: 14 },
  sectionList: { gap: 3 },
  sectionRow: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#EDF1ED' },
  sectionCopy: { flex: 1, gap: 2 },
  visibilityToggle: { width: 35, height: 21, justifyContent: 'center', padding: 2, borderRadius: 11, backgroundColor: '#C8D3CB' },
  visibilityToggleOn: { backgroundColor: palette.green },
  toggleKnob: { width: 17, height: 17, borderRadius: 9, backgroundColor: palette.white },
  toggleKnobOn: { alignSelf: 'flex-end' },
  orderButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#F1F4F1' },
  disabledButton: { opacity: 0.35 },
  themeList: { gap: 7 },
  themeOption: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderWidth: 1, borderColor: palette.line, borderRadius: 12, backgroundColor: '#FBFCFA' },
  themeSwatch: { width: 45, height: 32, borderWidth: 1, borderRadius: 8, padding: 4, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  swatchCard: { width: 20, height: 15, borderRadius: 4 },
  swatchAccent: { width: 8, height: 8, borderRadius: 4 },
  alarmCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  alarmIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: palette.paleGreen },
  alarmCopy: { flex: 1 },
});
