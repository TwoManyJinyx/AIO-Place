import { SymbolView } from 'expo-symbols';
import { usePathname } from 'expo-router';
import { TabList, TabSlot, TabTrigger, TabTriggerSlotProps, Tabs } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette, useThemedStyles } from '@/components/app-ui';

const links = [
  { name: 'home', href: '/', label: 'Home', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { name: 'money', href: '/money-tracking', label: 'Money', icon: { ios: 'chart.pie.fill', android: 'savings', web: 'savings' } },
  { name: 'schedule', href: '/schedule', label: 'Plan', icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' } },
  { name: 'tasks', href: '/tasks', label: 'Tasks', icon: { ios: 'checklist', android: 'checklist', web: 'checklist' } },
  { name: 'notes', href: '/notes', label: 'Notes', icon: { ios: 'note.text', android: 'sticky_note_2', web: 'sticky_note_2' } },
] as const;

const hiddenRoutes = [
  { name: 'settings', href: '/settings' },
  { name: 'note-editor', href: '/note-editor' },
] as const;

export default function AppTabs() {
  const width = useWindowDimensions().width;
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const wide = width >= 700;
  const editingNote = pathname === '/note-editor';
  const styles = useThemedStyles(baseStyles);

  return (
    <Tabs>
      {wide ? navigationBar(wide, insets.bottom, styles, editingNote) : null}
      <TabSlot style={styles.slot} />
      {!wide ? navigationBar(wide, insets.bottom, styles, editingNote) : null}
    </Tabs>
  );
}

function navigationBar(wide: boolean, bottomInset: number, styles: typeof baseStyles, hidden: boolean) {
  return (
    <TabList asChild>
      <View style={StyleSheet.flatten([styles.nav, wide ? styles.topNav : styles.bottomNav, !wide && { paddingBottom: Math.max(8, bottomInset) }, hidden && styles.hiddenNavigation])}>
        {wide ? (
          <View style={styles.brand}>
            <View style={styles.brandMark}><Text style={styles.brandGlyph}>A</Text></View>
            <Text style={styles.brandName}>AIO Place</Text>
          </View>
        ) : null}
        {links.map((link) => (
          <TabTrigger key={link.name} name={link.name} href={link.href} asChild>
            <NavigationLink icon={link.icon} label={link.label} wide={wide} styles={styles} />
          </TabTrigger>
        ))}
        {hiddenRoutes.map((route) => (
          <TabTrigger key={route.name} name={route.name} href={route.href} asChild>
            <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.hiddenRoute} />
          </TabTrigger>
        ))}
      </View>
    </TabList>
  );
}

function NavigationLink({
  icon,
  label,
  wide,
  isFocused,
  styles,
  ...props
}: TabTriggerSlotProps & {
  icon: (typeof links)[number]['icon'];
  label: string;
  wide: boolean;
  styles: typeof baseStyles;
}) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.link,
        wide ? styles.topLink : styles.bottomLink,
        isFocused && (wide ? styles.activeTopLink : styles.activeBottomLink),
        pressed && styles.pressed,
      ]}>
      <SymbolView
        name={icon}
        tintColor={isFocused ? palette.green : palette.muted}
        size={wide ? 18 : 20}
      />
      <Text style={[styles.linkText, wide && styles.topLinkText, isFocused && styles.activeText]}>{label}</Text>
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  nav: {
    backgroundColor: '#FFFFFF',
    zIndex: 2,
  },
  topNav: {
    width: '100%',
    maxWidth: 1120,
    minHeight: 64,
    paddingHorizontal: 24,
    paddingVertical: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  bottomNav: {
    width: '100%',
    minHeight: 61,
    paddingTop: 7,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: palette.line,
    elevation: 10,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginRight: 'auto' },
  brandMark: { width: 30, height: 30, borderRadius: 9, backgroundColor: palette.green, alignItems: 'center', justifyContent: 'center' },
  brandGlyph: { color: '#FFFFFF', fontSize: 19, lineHeight: 23, fontWeight: '700' },
  brandName: { color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  link: { minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  topLink: { flexDirection: 'row', gap: 7, paddingHorizontal: 12 },
  bottomLink: { flex: 1, gap: 3, paddingHorizontal: 4, paddingVertical: 3 },
  activeTopLink: { backgroundColor: palette.paleGreen },
  activeBottomLink: { backgroundColor: '#F0F6F1' },
  linkText: { color: palette.muted, fontSize: 10, fontWeight: '600' },
  topLinkText: { fontSize: 12 },
  activeText: { color: palette.green, fontWeight: '800' },
  slot: { flex: 1, backgroundColor: palette.paper },
  pressed: { opacity: 0.72 },
  hiddenNavigation: { display: 'none' },
  hiddenRoute: { display: 'none' },
});
