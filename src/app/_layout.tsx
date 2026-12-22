import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { AppDataProvider, useAppData } from '@/components/app-data';
import { ScheduleNotificationSync } from '@/components/schedule-notifications';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppDataProvider>
        <AppShell />
      </AppDataProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const { theme } = useAppData();
  return (
    <>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
      <ScheduleNotificationSync />
      <AppTabs />
    </>
  );
}
