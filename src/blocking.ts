import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
export type BlockingStatus = { authorized: boolean; selectedCount: number; activeSessionId: string | null; storedSessionId?: string | null; endsAt: number | null; protectionReady?: boolean; supportsSchedules?: boolean; supportsAllowlist?: boolean; scheduledActive?: boolean; appAuthorized?: boolean; appSelectionCount?: number; websiteAuthorized?: boolean; websiteCount?: number; websiteSupported?: boolean };
interface NativeBlocking {
  quietTimer?(action: string, session: string, end: number): Promise<import('./quietPlan').QuietState>;
  getStatus(): Promise<BlockingStatus>;
  updateWidget(raw: string): Promise<void>;
  authorizeUsage(): Promise<void>;
  getUsageReport(days: number): Promise<{ authorized: boolean; start: number; end: number; apps: { id: string; name: string; milliseconds: number }[] }>;
  presentUsageReport(days: number): Promise<void>;
  authorize(): Promise<void>;
  selectApps(): Promise<number>;
  startSession(id: string, endsAt: number): Promise<void>;
  endSession(id: string | null): Promise<void>;
  setSchedules(windows: string): Promise<void>;
  setBlockingMode(mode: string): Promise<void>;
}
const native = Platform.OS === 'web' ? null : requireOptionalNativeModule<NativeBlocking>('GroveFocus');
export const deviceTools = native;
export const blocker = Platform.OS === 'ios' ? native : null;
export const blockingAvailable = !!blocker;
