import { NotificationCoordinator } from './notificationCoordinator';
// Web is deliberately not described as having a reliable background alarm.
export const alertsSupported = false;
export async function requestAlerts() { return false; }
export async function syncReminder(_minutes: number | null): Promise<import('./notificationCoordinator').NoticeStatus> { return _minutes === null ? 'off' : 'unavailable'; }
export const notifications = new NotificationCoordinator({ supported: false,
  granted: async () => false, list: async () => [], cancel: async () => {}, schedule: async () => {},
});
