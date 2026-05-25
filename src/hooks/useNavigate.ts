import { useCallback } from 'react';

export type Page = 'login' | 'register' | 'dashboard' | 'add-transaction' | 'transactions';

export function useNavigate() {
  const goTo = useCallback((page: Page) => {
    window.dispatchEvent(new CustomEvent('navigate', { detail: page }));
  }, []);

  return { goTo };
}
