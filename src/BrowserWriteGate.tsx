import React, { PropsWithChildren } from 'react';

/** Native app storage has a single foreground application owner. */
export function BrowserWriteGate({ children }: PropsWithChildren) {
  return <>{children}</>;
}
