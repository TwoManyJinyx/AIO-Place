import { ReactNode, useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppData } from '@/components/app-data';
import { applyThemeStyles, getThemePalette, palette } from '@/components/app-theme';

export { palette };

export function useThemePalette() {
  return getThemePalette(useAppData().theme);
}

export function useThemedStyles<T extends Record<string, object>>(baseStyles: T) {
  const { theme } = useAppData();
  return useMemo(() => applyThemeStyles(baseStyles, theme), [baseStyles, theme]);
}

const moneyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatMoney(value: number) {
  return moneyFormatter.format(value);
}

export function Page({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.pageShell}>
      <View pointerEvents="none" style={styles.artwork}>
        <View style={styles.artGlow} />
      </View>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.header}>
      <View style={styles.eyebrowPill}>
        <View style={styles.eyebrowDot} />
        <Text style={styles.eyebrow}>{eyebrow}</Text>
      </View>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {action}
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function AppLoading() {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.loading}>
      <View style={styles.loadingMark}>
        <ActivityIndicator color={palette.white} />
      </View>
      <Text style={styles.loadingText}>Getting your day in order…</Text>
    </View>
  );
}

export function AppStorageError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.storageError}>
      <View style={styles.loadingMark}>
        <Text style={styles.errorMark}>!</Text>
      </View>
      <Text style={styles.errorTitle}>Your data needs attention</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <ActionButton label="Try again" onPress={onRetry} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  const styles = useThemedStyles(baseStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {action}
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  secondary = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  compact?: boolean;
}) {
  const styles = useThemedStyles(baseStyles);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        compact && styles.compactButton,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function ProgressBar({
  value,
  color = palette.green,
}: {
  value: number;
  color?: string;
}) {
  const styles = useThemedStyles(baseStyles);
  const percentage = Math.max(0, Math.min(100, value));
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${percentage}%`, backgroundColor: color }]} />
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  pageShell: { flex: 1, backgroundColor: palette.paper },
  artwork: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 210,
    height: 210,
    overflow: 'hidden',
  },
  artGlow: {
    width: 210,
    height: 210,
    borderBottomLeftRadius: 210,
    backgroundColor: '#B9E6CC',
    opacity: 0.28,
  },
  screen: { flex: 1, backgroundColor: 'transparent' },
  page: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
    gap: 16,
  },
  header: { gap: 4, marginBottom: 0 },
  eyebrowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#E7F3EA',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 3,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.green },
  eyebrow: { color: palette.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: palette.ink, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  card: {
    minWidth: 0,
    maxWidth: '100%',
    flexShrink: 1,
    backgroundColor: palette.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 17,
    gap: 13,
    shadowColor: '#073E26',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 10,
    elevation: 1,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeading: { color: palette.ink, fontSize: 17, fontWeight: '700' },
  button: {
    minHeight: 44,
    paddingHorizontal: 17,
    borderRadius: 9,
    backgroundColor: palette.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: { backgroundColor: palette.paleGreen },
  compactButton: { minHeight: 36, paddingHorizontal: 12 },
  buttonText: { color: palette.white, fontSize: 13, fontWeight: '700' },
  secondaryButtonText: { color: palette.green },
  pressed: { opacity: 0.78 },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: '#E5ECE6', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  emptyState: { paddingVertical: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { color: palette.ink, fontSize: 15, fontWeight: '700' },
  emptyBody: { color: palette.muted, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
    backgroundColor: palette.paper,
  },
  loadingMark: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.green,
  },
  loadingText: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  storageError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
    padding: 28,
    backgroundColor: palette.paper,
  },
  errorMark: { color: palette.white, fontSize: 23, fontWeight: '700' },
  errorTitle: { color: palette.ink, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  errorMessage: { maxWidth: 360, color: palette.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
