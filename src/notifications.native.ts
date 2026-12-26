import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NotificationCoordinator, NOTICE_PREFIX } from './notificationCoordinator';

Notifications.setNotificationHandler({ handleNotification: async () => ({
  shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
}) });
async function channel() {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('focus-complete', {
    name: 'Focus completion', importance: Notifications.AndroidImportance.HIGH,
    sound: 'default', vibrationPattern: [0, 200, 100, 200],
  });
}
export async function requestAlerts(): Promise<boolean> {
  await channel();
  const result = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return result.granted || result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}
export const alertsSupported = true;
export const notifications = new NotificationCoordinator({
  supported: true,
  granted: async () => { const p = await Notifications.getPermissionsAsync(); return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL; },
  list: async () => (await Notifications.getAllScheduledNotificationsAsync()).map(n => ({
    identifier: n.identifier, sessionId: n.content.data?.sessionId as string | undefined, endsAt: n.content.data?.endsAt as number | undefined,
  })),
  cancel: id => Notifications.cancelScheduledNotificationAsync(id),
  schedule: async session => {
    await channel();
    await Notifications.scheduleNotificationAsync({ identifier: NOTICE_PREFIX + session.id,
      content: { title: session.roomId ? 'Your shared countdown has ended.' : session.targetMinutes !== undefined ? 'Your focus target is complete.' : 'Look what you grew.', body: session.targetMinutes !== undefined ? 'Keep focusing, or open Grove to finish and grow your tree. Extra time counts, up to three hours.' : session.roomId ? 'Open Grove to confirm your room’s result.' : `${session.minutes} minutes made for ${session.tag.toLowerCase()}. Your tree is ready.`, sound: 'default', data: { sessionId: session.id, endsAt: session.endsAt } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(session.endsAt), channelId: 'focus-complete' },
    });
  },
});

let reminderQueue: Promise<unknown> = Promise.resolve();
export function syncReminder(minutes: number | null): Promise<import('./notificationCoordinator').NoticeStatus> {
  const task = reminderQueue.catch(() => undefined).then(async (): Promise<import('./notificationCoordinator').NoticeStatus> => {
    try {
      const identifier = 'grove-daily-reminder';
      const existing = (await Notifications.getAllScheduledNotificationsAsync()).find(n => n.identifier === identifier);
      if (minutes === null) { if (existing) await Notifications.cancelScheduledNotificationAsync(identifier); return 'off'; }
      const p = await Notifications.getPermissionsAsync();
      if (!p.granted && p.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) { if (existing) await Notifications.cancelScheduledNotificationAsync(identifier); return 'permission-needed'; }
      if (existing?.content.data?.minutes === minutes) return 'scheduled';
      await channel();
      await Notifications.scheduleNotificationAsync({ identifier, content: { title: 'A little time for yourself?', body: 'Your next little beginning is waiting in Grove.', sound: 'default', data: { minutes } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(minutes / 60), minute: minutes % 60, channelId: 'focus-complete' } });
      return 'scheduled';
    } catch { return 'error'; }
  });
  reminderQueue = task; return task;
}
