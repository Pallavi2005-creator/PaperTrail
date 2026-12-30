import { useEffect, useRef, useState } from 'react';

interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: { theme: string; size: string; width: number }): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client';
let loading: Promise<void> | undefined;

/** Loads Google's script once. It is only loaded when Google sign-in is set up. */
function loadGoogle(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      reject(new Error('Google could not be reached'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Google draws this button itself, and gives us a signed token for the server to check. */
export function GoogleButton({ clientId, onToken }: { clientId: string; onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let left = false;
    loadGoogle()
      .then(() => {
        const google = window.google?.accounts.id;
        if (left || !google || !container.current) return;
        google.initialize({ client_id: clientId, callback: ({ credential }) => onToken(credential) });
        google.renderButton(container.current, { theme: 'outline', size: 'large', width: 300 });
      })
      .catch(() => !left && setFailed(true));
    return () => {
      left = true;
    };
  }, [clientId, onToken]);

  if (failed) return <p className="text-sm text-muted-foreground">Google sign-in could not be loaded.</p>;
  return <div ref={container} className="flex min-h-11 justify-center" />;
}
