'use client';

import { useEffect } from 'react';

export function BodyMode({ mode }: { mode: 'world' | 'simple' }) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const active = mode === 'world' ? 'world-mode' : 'simple-mode';
    const inactive = mode === 'world' ? 'simple-mode' : 'world-mode';

    html.classList.remove(inactive);
    body.classList.remove(inactive);
    html.classList.add(active);
    body.classList.add(active);

    return () => {
      html.classList.remove(active);
      body.classList.remove(active);
    };
  }, [mode]);

  return null;
}
