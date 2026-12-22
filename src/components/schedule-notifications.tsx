import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { NativeModules, Platform } from 'react-native';
import { ScheduleItem, useAppData } from '@/components/app-data';

const CHANNEL_ID = 'schedule-alerts';
const REMINDER_CATEGORY_ID = 'schedule-reminder';
const ALARM_CATEGORY_ID = 'schedule-alarm';
const MAX_ALERTED_EVENTS = 30;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function getScheduleDate(item: ScheduleItem) {
  const [year, month, day] = item.date.split('-').map(Number);
  const [hours, minutes] = item.time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

async function configureAlerts() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Schedule alerts',
      description: 'Reminders and alarms for your scheduled plans.',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 300, 180, 300],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY_ID, [
    {
      identifier: 'mute-reminder',
      buttonTitle: 'Mute reminder',
      options: { isDestructive: true, opensAppToForeground: false },
    },
  ]);
  await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
    {
      identifier: 'dismiss-alarm',
      buttonTitle: 'Dismiss alarm',
      options: { isDestructive: true, opensAppToForeground: false },
    },
  ]);
}

export async function requestScheduleAlertPermission() {
  if (Platform.OS === 'web') {
    return false;
  }

  await configureAlerts();
  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  return permission.granted;
}

export async function openExactAlarmSettings() {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 31) return;
  const IntentLauncher = await import('expo-intent-launcher');
  await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', {
    data: 'package:com.twomanyjinyx.aioplace',
  });
}

async function syncScheduleAlerts(schedule: ScheduleItem[], enabled: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) {
    if (Platform.OS === 'android') {
      const alarmModule = NativeModules.PersistentAlarmModule;
      if (alarmModule && typeof alarmModule.syncAlarms === 'function') {
        await alarmModule.syncAlarms([]);
      }
    }
    return;
  }

  const permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) {
    throw new Error('Notification permission is off. Re-enable it in your phone settings.');
  }

  await configureAlerts();
  const now = Date.now();
  const upcoming = schedule
    .filter((item) => !item.done && getScheduleDate(item).getTime() > now)
    .sort((a, b) => getScheduleDate(a).getTime() - getScheduleDate(b).getTime())
    .slice(0, MAX_ALERTED_EVENTS);

  if (Platform.OS === 'android') {
    const alarmModule = NativeModules.PersistentAlarmModule;
    if (!alarmModule || typeof alarmModule.syncAlarms !== 'function') {
      throw new Error('Persistent Android alarm support is not available in this build.');
    }
    await alarmModule.syncAlarms(upcoming.map((item) => ({
      id: item.id,
      title: item.title,
      timestamp: getScheduleDate(item).getTime(),
    })));
  }

  for (const item of upcoming) {
    const startsAt = getScheduleDate(item);
    const baseContent = {
      body: `${formatTime(item.time)} · ${item.title}`,
      sound: 'default' as const,
      data: { scheduleItemId: item.id },
    };
    const reminderAt = new Date(startsAt.getTime() - 10 * 60 * 1000);

    if (reminderAt.getTime() > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `aio-${encodeURIComponent(item.id)}-reminder`,
        content: {
          ...baseContent,
          title: 'Starting in 10 minutes',
          categoryIdentifier: REMINDER_CATEGORY_ID,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderAt,
          channelId: CHANNEL_ID,
        },
      });
    }

    if (Platform.OS !== 'android') {
      await Notifications.scheduleNotificationAsync({
        identifier: `aio-${encodeURIComponent(item.id)}-start`,
        content: {
          ...baseContent,
          title: 'It’s time',
          categoryIdentifier: ALARM_CATEGORY_ID,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: startsAt,
          channelId: CHANNEL_ID,
        },
      });
    }
  }
}

export function ScheduleNotificationSync() {
  const { ready, schedule, scheduleAlertsEnabled, setNotificationError } = useAppData();
  const revision = useRef(0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;

    const currentRevision = ++revision.current;
    queue.current = queue.current
      .catch(() => undefined)
      .then(async () => {
        if (currentRevision !== revision.current) return;
        try {
          await syncScheduleAlerts(schedule, scheduleAlertsEnabled);
          if (currentRevision === revision.current) setNotificationError(null);
        } catch (error) {
          console.error('Could not update schedule alerts.', error);
          if (currentRevision === revision.current) {
            setNotificationError(
              error instanceof Error ? error.message : 'Schedule alerts could not be updated.',
            );
          }
        }
      });

    return () => {
      if (revision.current === currentRevision) revision.current += 1;
    };
  }, [ready, schedule, scheduleAlertsEnabled, setNotificationError]);

  return null;
}
