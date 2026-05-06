import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { router } from "expo-router";
import { apiFetch, storeToken, clearToken, getToken } from "../lib/api";

export type UserRole = "client" | "builder" | "contractor";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  username: string;
  role: UserRole;
  companyName?: string;
  avatar?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: SignupData) => Promise<void>;
  logout: () => Promise<void>;
  loginAsDemo: (role: UserRole) => Promise<void>;
}

export interface SignupData {
  fullName: string;
  email: string;
  phone: string;
  username: string;
  password: string;
  role: UserRole;
  companyName?: string;
  inviteCode?: string;
}

const DEMO_IDS = ["builder-1", "contractor-1", "client-1"] as const;

/**
 * Returns true if the user is one of the three seeded demo accounts.
 * Use this everywhere instead of duplicating the ID check.
 */
export function isDemoUser(user: User | null): boolean {
  if (!user) return false;
  return (DEMO_IDS as readonly string[]).includes(user.id);
}

const ALL_STORAGE_KEYS = [
  "buildflow_jwt",
  "buildflow_data_version",
  "@buildflow_onboarded_v1",
  "@buildflow_notif_banner_dismissed",
  "@buildflow_notif_asked",
  "@buildflow_thread_read",
  "@buildflow_approval_viewed",
  "@buildflow_archived",
  "@buildflow_quote_presets",
];

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on startup — if JWT is valid, the user stays logged in.
  // If JWT is expired/invalid, it's cleared and the auth guard sends them to onboarding.
  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await apiFetch("/auth/me");
        if (res.ok) {
          const u = (await res.json()) as User;
          setUser(u);
        } else {
          await clearToken();
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      throw new Error(body.error ?? "Invalid email or password");
    }
    const { token, user: u } = (await res.json()) as { token: string; user: User };
    await storeToken(token);
    setUser(u);
  }, []);

  const signup = useCallback(async (data: SignupData) => {
    const res = await apiFetch("/auth/signup", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      throw new Error(body.error ?? "Signup failed");
    }
    const { token, user: u } = (await res.json()) as { token: string; user: User };
    await storeToken(token);
    setUser(u);
  }, []);

  const loginAsDemo = useCallback(
    async (role: UserRole) => {
      // Block demo login if a real (non-demo) user is currently signed in
      if (user && !isDemoUser(user)) return;

      const emailMap: Record<UserRole, string> = {
        builder:    "marcus@riveraconstruction.com",
        contractor: "sarah@chenplumbing.com",
        client:     "thompson@email.com",
      };
      await login(emailMap[role], "demo1234");
    },
    [login, user]
  );

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove(ALL_STORAGE_KEYS);
    setUser(null);
    router.replace("/onboarding");
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, loginAsDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
