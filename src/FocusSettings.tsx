import React, { useEffect, useState } from 'react';
import { Text } from './LocalizedText';
import { Modal, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import type { useGrove } from './useGrove';
import type { useFocusServices } from './useFocusServices';
import { s } from './styles';
import { COLORS as C, Icon } from './art';

export function FocusSettings({ g, services }: { g: ReturnType<typeof useGrove>; services: ReturnType<typeof useFocusServices> }) {
  const [ids, setIds] = useState<string[]>([]), [query, setQuery] = useState('');
  const state = g.state!;
  const disabled = !!state.active || g.starting;
  useEffect(() => { setIds(services.apps.filter(a => a.selected).map(a => a.id)); setQuery(''); }, [services.apps]);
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
    <Text style={[s.sectionHeading, { marginTop: 24 }]}>Protected focus</Text>
    <View style={[s.row, { justifyContent: 'space-between', marginTop: 10 }]}><Text style={s.bodyLabel}>Protect focus sessions</Text><Switch accessibilityLabel="Protect focus sessions" value={state.strict} disabled={disabled || (!services.blockingAvailable && !state.strict)} trackColor={{ true: C.green }} onValueChange={value => g.dispatch({ type: 'choose', strict: value })}/></View>
    <Text style={s.body}>{!services.blockingAvailable ? 'Unavailable in Expo Go and the browser. This needs Grove’s custom native build.' : Platform.OS === 'ios' ? 'Choose distractions with Apple’s private picker. Authorize Screen Time, then use sessions of at least 15 minutes.' : 'With your permission, Grove uses foreground app names to shield distractions during a session, following the blocklist or allowlist saved below. It does not read screen content or send usage to a server. You can disable the shield in Accessibility settings at any time.'}</Text>
    {services.blockingAvailable && <>
      <Text style={[s.noteBody, { marginVertical: 12 }]}>{(services.blockingStatus?.appAuthorized ?? services.blockingStatus?.authorized) ? 'App shield permission granted' : 'App shield permission not granted'} · {services.blockingStatus?.appSelectionCount ?? services.blockingStatus?.selectedCount ?? 0} app selections</Text>
      <Pressable accessibilityRole="button" disabled={disabled} onPress={() => void services.configure()} style={[s.button, s.secondaryButton, disabled && { opacity: .4 }]}><Text style={[s.buttonText, { color: C.ink }]}>Authorize and choose apps</Text></Pressable>
    </>}
    {services.error && <View accessibilityRole="alert" style={[s.errorBanner, { marginHorizontal: 0, marginTop: 14 }]}><Text style={s.errorText}>{services.error}</Text><Pressable accessibilityRole="button" onPress={services.dismissError}><Text style={s.textLink}>Dismiss</Text></Pressable></View>}
    <Modal visible={services.apps.length > 0} transparent animationType="slide" onRequestClose={services.closeApps}>
      <View style={s.overlay}><View style={s.sheet} accessibilityViewIsModal><View style={s.sheetHeader}><Text style={s.sheetTitle}>{state.guardMode === 'allowlist' ? 'Choose allowed apps' : 'Choose distractions'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Close app picker" onPress={services.closeApps} style={s.iconButton}><Icon name="close"/></Pressable></View>
        <Text style={s.noteBody}>{state.guardMode === 'allowlist' ? 'Choose at least one allowed app. Other launchable apps will be shielded while protection is active.' : 'Only the apps you select will be shielded.'} Grove, launchers, Settings and dialers remain accessible.</Text>
        <TextInput accessibilityLabel="Search installed apps" placeholder="Search apps…" value={query} onChangeText={setQuery} style={{ padding: 12, borderColor: C.line, borderWidth: 1, borderRadius: 10, marginVertical: 12, color: C.ink }}/>
        <ScrollView style={{ maxHeight: 320 }}>{services.apps.filter(a => a.name.toLowerCase().includes(query.toLowerCase())).map(app => <Pressable key={app.id} accessibilityRole="checkbox" accessibilityState={{ checked: ids.includes(app.id) }} accessibilityLabel={app.name} onPress={() => setIds(old => old.includes(app.id) ? old.filter(id => id !== app.id) : [...old, app.id])} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, minHeight: 48 }}><Text verbatim style={[s.bodyLabel, { flex: 1 }]}>{app.name}</Text>{ids.includes(app.id) && <Icon name="check" color={C.green}/>}</Pressable>)}</ScrollView>
        <Pressable accessibilityRole="button" disabled={state.guardMode === 'allowlist' && ids.length === 0} onPress={() => void services.selectAndroidApps(ids)} style={[s.button, { marginTop: 14 }, state.guardMode === 'allowlist' && ids.length === 0 && { opacity: .4 }]}><Text style={s.buttonText}>Save {ids.length} selections</Text></Pressable>
      </View></View>
    </Modal>
  </>;
}
