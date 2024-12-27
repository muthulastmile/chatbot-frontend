'use client';

import { useEffect } from 'react';

export function SidebarStateHandler() {
  useEffect(() => {
    const currentState = document.cookie
      .split('; ')
      .find((row) => row.startsWith('sidebar:state='))
      ?.split('=')[1];

    if (currentState !== 'false') {
      document.cookie = 'sidebar:state=false; path=/; max-age=604800';
      window.location.reload();
    }
  }, []);
  return null;
}
