'use client';

import { useEffect } from 'react';
import { GAME_SCRIPTS } from '@/lib/game-scripts';

declare global {
  interface Window {
    __gameLoading?: boolean;
  }
}

// Starts the game once React has finished with the page. async = false keeps the files in order.
export function GameLoader() {
  useEffect(() => {
    if (window.__gameLoading) return;
    window.__gameLoading = true;
    for (const src of GAME_SCRIPTS) {
      const script = document.createElement('script');
      script.src = `${src}?v=${process.env.NEXT_PUBLIC_BUILD}`; // the same address the offline copy uses
      script.async = false;
      script.onerror = () => {
        const status = document.getElementById('loadT');
        if (status) status.textContent = 'Loading failed. Check your internet connection and reload the page.';
      };
      document.head.append(script);
    }
  }, []);

  return null;
}
