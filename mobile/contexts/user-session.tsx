import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { RegisteredUser } from '@/lib/types';

const USER_KEY = 'sos-user';
const ONBOARDING_KEY = 'sos-onboarding-done';

type UserSessionContextValue = {
  user: RegisteredUser | null;
  isLoadingSession: boolean;
  isFirstLaunch: boolean;
  setUserSession: (nextUser: RegisteredUser) => Promise<void>;
  clearUserSession: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
};

const UserSessionContext = createContext<UserSessionContextValue | null>(null);

export function UserSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);

  useEffect(() => {
    const load = async () => {
      const cached = await SecureStore.getItemAsync(USER_KEY);
      const onboardingDone = await SecureStore.getItemAsync(ONBOARDING_KEY);

      if (!onboardingDone) {
        setIsFirstLaunch(false);
      }

      if (!cached) {
        setIsLoadingSession(false);
        return;
      }

      try {
        setUser(JSON.parse(cached) as RegisteredUser);
      } catch {
        await SecureStore.deleteItemAsync(USER_KEY);
      }

      setIsLoadingSession(false);
    };

    load();
  }, []);

  const value = useMemo<UserSessionContextValue>(
    () => ({
      user,
      isLoadingSession,
      isFirstLaunch,
      setUserSession: async (nextUser) => {
        setUser(nextUser);
        await SecureStore.setItemAsync(USER_KEY, JSON.stringify(nextUser));
      },
      clearUserSession: async () => {
        setUser(null);
        await SecureStore.deleteItemAsync(USER_KEY);
      },
      completeOnboarding: async () => {
        setIsFirstLaunch(false);
        await SecureStore.setItemAsync(ONBOARDING_KEY, 'true');
      },
    }),
    [isFirstLaunch, isLoadingSession, user]
  );

  return <UserSessionContext.Provider value={value}>{children}</UserSessionContext.Provider>;
}

export function useUserSession() {
  const context = useContext(UserSessionContext);
  if (!context) {
    throw new Error('useUserSession must be used within UserSessionProvider');
  }
  return context;
}
