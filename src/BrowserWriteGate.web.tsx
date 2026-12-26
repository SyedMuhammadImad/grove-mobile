import React, { PropsWithChildren, useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS as C, Icon } from './art';
import { s } from './styles';
import { Button, u } from './ui';

type GateState = 'checking' | 'open' | 'another-tab' | 'waiting' | 'unavailable';

/** Hold the origin's exclusive writer lock for the lifetime of the Grove app. */
export function BrowserWriteGate({ children }: PropsWithChildren) {
  const [state, setState] = useState<GateState>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    let release: (() => void) | undefined;

    if (!navigator.locks) {
      setState('unavailable');
      return;
    }

    // The first request is nonblocking. An explicit retry queues behind
    // the current owner, including engines that release a closed tab's lock
    // asynchronously. Cancel the queued request when this page unmounts.
    const controller = attempt > 0 ? new AbortController() : undefined;
    const options: LockOptions = controller
      ? { mode: 'exclusive', signal: controller.signal }
      : { mode: 'exclusive', ifAvailable: true };
    void navigator.locks.request('grove-state-writer-v1', options, lock => {
      if (!mounted) return;
      if (!lock) {
        setState('another-tab');
        return;
      }
      // Mounting GroveApp starts its storage reader/writer. Only the lock
      // owner may mount it, and closing the document releases the lock.
      return new Promise<void>(resolve => {
        release = resolve;
        setState('open');
      });
    }).catch(() => {
      if (mounted) setState('unavailable');
    });

    return () => {
      mounted = false;
      controller?.abort();
      release?.();
    };
  }, [attempt]);

  if (state === 'open') return <>{children}</>;

  const retry = () => {
    setState('waiting');
    setAttempt(value => value + 1);
  };

  return <SafeAreaView style={[s.loading, { padding: 24 }]}>
    <Icon name="leaf" size={44}/>
    <Text style={u.title}>Grove</Text>
    {state === 'checking' ? <ActivityIndicator color={C.green}/> :
      state === 'another-tab' ? <>
        <Text accessibilityRole="alert" style={[u.body, { textAlign: 'center' }]}>Grove is already open in another tab. Close the other Grove tab to protect your saved progress, then retry here.</Text>
        <Button onPress={retry}>Retry opening Grove</Button>
      </> : state === 'waiting' ? <>
        <Text accessibilityRole="alert" style={[u.body, { textAlign: 'center' }]}>Waiting for the other Grove tab to close. Your saved progress is protected.</Text>
        <ActivityIndicator color={C.green}/>
        <Button secondary onPress={() => { setState('checking'); setAttempt(0); }}>Cancel wait</Button>
      </> : <>
        <Text accessibilityRole="alert" style={[u.body, { textAlign: 'center' }]}>This browser could not secure your saved forest. Open Grove through its secure link in a current supported browser.</Text>
        <Button onPress={retry}>Retry opening Grove</Button>
      </>}
  </SafeAreaView>;
}
