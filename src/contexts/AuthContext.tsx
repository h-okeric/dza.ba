import * as React from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { AccountType, Profile, ProfileContacts } from '@/types/database';

export interface SignUpParams {
  email: string;
  password: string;
  displayName: string;
  accountType: AccountType;
}

export interface AuthActionResult {
  error: AuthError | Error | null;
}

export interface SignUpResult extends AuthActionResult {
  session: Session | null;
  user: User | null;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  contacts: ProfileContacts | null;
  loading: boolean;
  isRecoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (params: SignUpParams) => Promise<SignUpResult>;
  signOut: () => Promise<AuthActionResult>;
  resetPasswordForEmail: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

const NOT_CONFIGURED_ERROR = new Error('Supabase is not configured');

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = React.createContext<AuthContextValue | null>(null);

async function fetchUserRecords(userId: string): Promise<{
  profile: Profile | null;
  contacts: ProfileContacts | null;
}> {
  const [profileRes, contactsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('profile_contacts').select('*').eq('profile_id', userId).maybeSingle(),
  ]);

  return {
    profile: profileRes.error ? null : profileRes.data,
    contacts: contactsRes.error ? null : contactsRes.data,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [contacts, setContacts] = React.useState<ProfileContacts | null>(null);
  const [loading, setLoading] = React.useState<boolean>(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = React.useState<boolean>(false);

  const activeUserIdRef = React.useRef<string | null>(null);

  const loadUserRecords = React.useCallback(async (userId: string | null) => {
    activeUserIdRef.current = userId;

    if (!userId || !isSupabaseConfigured) {
      setProfile(null);
      setContacts(null);
      return;
    }

    const records = await fetchUserRecords(userId);
    if (activeUserIdRef.current === userId) {
      setProfile(records.profile);
      setContacts(records.contacts);
    }
  }, []);

  React.useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const initialize = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!isMounted) {
          return;
        }

        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          await loadUserRecords(initialSession.user.id);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setIsRecoveryMode(false);
      }

      if (nextSession?.user) {
        void loadUserRecords(nextSession.user.id);
      } else {
        activeUserIdRef.current = null;
        setProfile(null);
        setContacts(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserRecords]);

  const signIn = React.useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured) {
        return { error: NOT_CONFIGURED_ERROR };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      return { error };
    },
    [],
  );

  const signUp = React.useCallback(
    async ({
      email,
      password,
      displayName,
      accountType,
    }: SignUpParams): Promise<SignUpResult> => {
      if (!isSupabaseConfigured) {
        return { error: NOT_CONFIGURED_ERROR, session: null, user: null };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/onboarding`,
          data: {
            account_type: accountType,
            display_name: displayName.trim(),
          },
        },
      });

      if (!error && data.session?.user) {
        await loadUserRecords(data.session.user.id);
      }

      return {
        error,
        session: data.session,
        user: data.user,
      };
    },
    [loadUserRecords],
  );

  const signOut = React.useCallback(async (): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: NOT_CONFIGURED_ERROR };
    }

    const { error } = await supabase.auth.signOut();
    if (!error) {
      activeUserIdRef.current = null;
      setSession(null);
      setUser(null);
      setProfile(null);
      setContacts(null);
      setIsRecoveryMode(false);
    }

    return { error };
  }, []);

  const resetPasswordForEmail = React.useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured) {
        return { error: NOT_CONFIGURED_ERROR };
      }

      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      return { error };
    },
    [],
  );

  const updatePassword = React.useCallback(
    async (newPassword: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured) {
        return { error: NOT_CONFIGURED_ERROR };
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (!error) {
        setIsRecoveryMode(false);
      }

      return { error };
    },
    [],
  );

  const refreshProfile = React.useCallback(async () => {
    if (!user) {
      return;
    }
    await loadUserRecords(user.id);
  }, [loadUserRecords, user]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      contacts,
      loading,
      isRecoveryMode,
      signIn,
      signUp,
      signOut,
      resetPasswordForEmail,
      updatePassword,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      contacts,
      loading,
      isRecoveryMode,
      signIn,
      signUp,
      signOut,
      resetPasswordForEmail,
      updatePassword,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
