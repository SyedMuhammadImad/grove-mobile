import React, { useEffect, useState } from 'react';
import { Text } from './LocalizedText';
import { AppState } from 'react-native';
import { blocker } from './blocking';
import { Button, Card, Field, u } from './ui';

export function WebsiteSettings({ locked, refresh }: { locked: boolean; refresh: () => Promise<void> }) {
  const [text, setText] = useState(''), [authorized, setAuthorized] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    const read = async (initial = false) => {
      try {
        const state = await blocker?.getWebsiteProtection?.();
        if (alive && state) { setAuthorized(state.authorized); if (initial) { setText(state.sites.join('\n')); setLoaded(true); } }
      } catch { if (alive) setMessage('Website settings could not be read. Reopen Settings to retry.'); }
    };
    void read(true);
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void read(); });
    return () => { alive = false; sub.remove(); };
  }, []);
  const run = async (action: () => Promise<void>) => { if (busy || locked || !loaded) return; setBusy(true); setMessage(''); try { await action(); await refresh(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Website settings could not be saved.'); } finally { setBusy(false); } };
  return <Card><Text style={u.h2}>Website focus · Chrome</Text>
    <Text style={u.body}>Optional, separate protection for Chrome on Android. It reads only Chrome’s visible address bar, matches your domain list and covers a match during protected focus or Time Guard. Addresses and browsing history are never saved or sent to a server. Website rules stay on this phone and are excluded from cloud sync and backups.</Text>
    <Text style={u.muted}>Enabling this service gives Grove Android’s screen-content accessibility capability. The app shield above does not need that capability. Continue only if you want website matching. You can revoke either permission in Accessibility settings.</Text>
    <Text style={u.small}>{authorized ? 'Website permission granted' : 'Website permission off'}</Text>
    <Text style={u.muted}>On the next page, choose Grove website shield (Chrome). Android may ask you to allow restricted settings for an app installed from an APK.</Text>
    <Button secondary disabled={locked || busy || !loaded} onPress={() => void run(async () => { await blocker!.authorizeWebsites!(); })}>Open website permission settings</Button>
    <Field accessibilityLabel="Blocked website domains, one per line" multiline autoCapitalize="none" autoCorrect={false} editable={!locked && !busy && loaded} maxLength={13000} value={text} onChangeText={setText} placeholder={'youtube.com\ninstagram.com'}/>
    <Button disabled={locked || busy || !loaded} onPress={() => void run(async () => {
      const sites = text.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
      await blocker!.setBlockedSites!(sites);
      const saved = await blocker!.getWebsiteProtection!(); setText(saved.sites.join('\n'));
      setMessage(`Saved ${saved.sites.length} website rules on this phone.${saved.authorized ? '' : ' Website permission is still off.'}`);
    })}>Save website list</Button>
    <Text style={u.muted}>Up to 50 domains; subdomains are included. For example youtube.com also matches m.youtube.com. Chrome only: other browsers, embedded browsers and hidden address bars may bypass this. You can block a whole browser with the app shield for broader protection. This is a focus aid and remains bypassable by changing phone permissions.</Text>
    {!!message && <Text accessibilityRole="alert" style={u.body}>{message}</Text>}
  </Card>;
}
