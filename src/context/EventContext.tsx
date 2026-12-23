import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  buildFallbackBundle,
  fetchActivePublicEvent,
} from '../services/publicEventService';
import type { PublicEventBundle } from '../types/database';

interface EventContextValue {
  bundle: PublicEventBundle;
  loading: boolean;
  refreshEvent: () => Promise<void>;
}

const EventContext = createContext<EventContextValue | undefined>(undefined);

export const EventProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bundle, setBundle] = useState<PublicEventBundle>(() => buildFallbackBundle());
  const [loading, setLoading] = useState<boolean>(true);

  const refreshEvent = useCallback(async () => {
    setLoading(true);
    try {
      const next = await Promise.race([
        fetchActivePublicEvent(),
        new Promise<PublicEventBundle>((resolve) => {
          window.setTimeout(() => resolve(buildFallbackBundle()), 6000);
        }),
      ]);
      setBundle(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshEvent();
  }, [refreshEvent]);

  return (
    <EventContext.Provider value={{ bundle, loading, refreshEvent }}>
      {children}
    </EventContext.Provider>
  );
};

export function usePublicEvent() {
  const ctx = useContext(EventContext);
  if (!ctx) {
    throw new Error('usePublicEvent must be used inside EventProvider');
  }
  return ctx;
}
