import React from 'react';
import { Text } from './LocalizedText';
import { Platform, Pressable, Switch, View } from 'react-native';
import type { useGrove } from './useGrove';
import type { useFocusServices } from './useFocusServices';
import { s } from './styles';
import { COLORS as C } from './art';

export function FocusSettings({ g, services }: { g: ReturnType<typeof useGrove>; services: ReturnType<typeof useFocusServices> }) {
  const state = g.state!;
  const disabled = !!state.active || g.starting;
  const notificationText = state.alerts
    ? services.noticeStatus === 'scheduled' ? 'A completion alert is scheduled for this session.'
      : services.noticeStatus === 'permission-needed' ? 'Permission is off. Allow notifications in your phone’s Settings.'
      : services.noticeStatus === 'error' ? 'The alert could not be scheduled. Retry before locking your phone.'
      : services.alertsSupported ? 'A local alert will be scheduled when you start a session.' : 'Background alerts are unavailable in the browser.'
    : 'Optional sound and notification when your tree is ready.';
  return <>
    <Text style={[s.sectionHeading, { marginTop: 22 }]}>Completion alerts</Text>
    <View style={[s.row, { justifyContent: 'space-between', marginTop: 10 }]}><Text style={s.bodyLabel}>Notify me when I finish</Text><Switch accessibilityLabel="Completion alerts" value={state.alerts} disabled={disabled || (!services.alertsSupported && !state.alerts)} trackColor={{ true: C.green }} onValueChange={async value => { if (!value || await services.enableAlerts()) g.dispatch({ type: 'choose', alerts: value }); }}/></View>
    <Text style={s.body}>{notificationText} Delivery depends on your phone’s notification and battery settings; silent mode or Focus may suppress sound.</Text>
    {services.noticeStatus === 'error' && <Pressable accessibilityRole="button" onPress={services.retry}><Text style={s.textLink}>Retry completion alert</Text></Pressable>}
    {Platform.OS !== 'android' && <>
    <Text style={[s.sectionHeading, { marginTop: 24 }]}>Protected focus</Text>
    <View style={[s.row, { justifyContent: 'space-between', marginTop: 10 }]}><Text style={s.bodyLabel}>Protect focus sessions</Text><Switch accessibilityLabel="Protect focus sessions" value={state.strict} disabled={disabled || (!services.blockingAvailable && !state.strict)} trackColor={{ true: C.green }} onValueChange={value => g.dispatch({ type: 'choose', strict: value })}/></View>
    <Text style={s.body}>{!services.blockingAvailable ? 'Unavailable in Expo Go and the browser. This needs Grove’s custom native build.' : 'Choose distractions with Apple’s private picker. Authorize Screen Time, then use sessions of at least 15 minutes.'}</Text>
    {services.blockingAvailable && <>
      <Text style={[s.noteBody, { marginVertical: 12 }]}>{(services.blockingStatus?.appAuthorized ?? services.blockingStatus?.authorized) ? 'App shield permission granted' : 'App shield permission not granted'} · {services.blockingStatus?.appSelectionCount ?? services.blockingStatus?.selectedCount ?? 0} app selections</Text>
      <Pressable accessibilityRole="button" disabled={disabled} onPress={() => void services.configure()} style={[s.button, s.secondaryButton, disabled && { opacity: .4 }]}><Text style={[s.buttonText, { color: C.ink }]}>Authorize and choose apps</Text></Pressable>
    </>}
    </>}
    {services.error && <View accessibilityRole="alert" style={[s.errorBanner, { marginHorizontal: 0, marginTop: 14 }]}><Text style={s.errorText}>{services.error}</Text><Pressable accessibilityRole="button" onPress={services.dismissError}><Text style={s.textLink}>Dismiss</Text></Pressable></View>}
  </>;
}
