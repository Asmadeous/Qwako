import { createContext, useContext, useEffect, useRef } from 'react';

import { useAuth } from '../../hooks';
import useFetch from '@/utils/useFetch';
import { resetConsumer, setCableToken, subscribe } from '@/utils/cable';
import { playChime } from '@/utils/chime';

const NotificationsContext = createContext({ data: null, reload: () => {} });

// Notifications for the bell and the notifications page. They update the moment
// something happens (websocket), with a check every minute as a fallback.
export const NotificationsProvider = ({ children }) => {
  const { user } = useAuth();
  const state = useFetch(user ? '/notifications' : null);
  // Set while rendering, so pages that subscribe first already sign in with it.
  setCableToken(user?.cable_token);
  const signedInAs = useRef(user?.id);

  useEffect(() => {
    // Someone signed in or out: reconnect the websocket as them.
    if (signedInAs.current !== user?.id) {
      signedInAs.current = user?.id;
      resetConsumer();
    }
    if (!user) return undefined;
    const team = user.role === 'admin' || user.role === 'staff';
    return subscribe({ channel: 'NotificationsChannel' }, ({ kind } = {}) => {
      // The owner's team hears a tone when a guest or visitor writes.
      if (team && (kind === 'message' || kind === 'contact')) playChime();
      state.reload();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(() => document.visibilityState === 'visible' && state.reload(), 60000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return <NotificationsContext.Provider value={state}>{children}</NotificationsContext.Provider>;
};

export const useNotifications = () => useContext(NotificationsContext);
