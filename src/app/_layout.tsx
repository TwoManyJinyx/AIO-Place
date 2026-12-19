import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { AppDataProvider } from '@/components/app-data';
import { ScheduleNotificationSync } from '@/components/schedule-notifications';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppDataProvider>
        <>
          <ScheduleNotificationSync />
          <AppTabs />
        </>
      </AppDataProvider>
    </ThemeProvider>
  );
}
