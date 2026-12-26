import * as React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { fetchTotalUnreadCount } from '@/lib/messages';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface UnreadMessagesContextValue {
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const UnreadMessagesContext =
  React.createContext<UnreadMessagesContextValue | null>(null);

export function UnreadMessagesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [unreadState, setUnreadState] = React.useState<{
    userId: string | null;
    count: number;
  }>({ userId: null, count: 0 });

  const activeUserIdRef = React.useRef<string | null>(null);

  const refreshUnreadCount = React.useCallback(async () => {
    const userId = user?.id ?? null;
    activeUserIdRef.current = userId;

    if (!userId || !isSupabaseConfigured) {
      return;
    }

    const count = await fetchTotalUnreadCount(userId);
    if (activeUserIdRef.current === userId) {
      setUnreadState({ userId, count });
    }
  }, [user?.id]);

  React.useEffect(() => {
    const userId = user?.id ?? null;
    activeUserIdRef.current = userId;

    if (!userId || !isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const loadInitial = async () => {
      const count = await fetchTotalUnreadCount(userId);
      if (isMounted && activeUserIdRef.current === userId) {
        setUnreadState({ userId, count });
      }
    };

    void loadInitial();

    const channel = supabase
      .channel(`unread-messages:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          void refreshUnreadCount();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
        },
        () => {
          void refreshUnreadCount();
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [user?.id, refreshUnreadCount]);

  const unreadCount =
    user && isSupabaseConfigured && unreadState.userId === user.id
      ? unreadState.count
      : 0;

  const value = React.useMemo<UnreadMessagesContextValue>(
    () => ({
      unreadCount,
      refreshUnreadCount,
    }),
    [unreadCount, refreshUnreadCount],
  );

  return (
    <UnreadMessagesContext.Provider value={value}>
      {children}
    </UnreadMessagesContext.Provider>
  );
}
