import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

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

const DEMO_USERS: Record<UserRole, User> = {
  builder: {
    id: "builder-1",
    fullName: "Marcus Rivera",
    email: "marcus@riveraconstruction.com",
    phone: "+1 555-0101",
    username: "marcusrivera",
    role: "builder",
    companyName: "Rivera Construction Co.",
  },
  contractor: {
    id: "contractor-1",
    fullName: "Sarah Chen",
    email: "sarah@chenplumbing.com",
    phone: "+1 555-0102",
    username: "sarahchen",
    role: "contractor",
    companyName: "Chen Plumbing & HVAC",
  },
  client: {
    id: "client-1",
    fullName: "James & Lisa Thompson",
    email: "thompson@email.com",
    phone: "+1 555-0103",
    username: "thompson_family",
    role: "client",
  },
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("buildflow_user")
      .then((stored) => {
        if (stored) {
          setUser(JSON.parse(stored));
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const persistUser = useCallback(async (u: User) => {
    await AsyncStorage.setItem("buildflow_user", JSON.stringify(u));
    setUser(u);
  }, []);

  const login = useCallback(
    async (email: string, _password: string) => {
      const demoUser = Object.values(DEMO_USERS).find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (demoUser) {
        await persistUser(demoUser);
        return;
      }
      const stored = await AsyncStorage.getItem(`buildflow_account_${email}`);
      if (stored) {
        await persistUser(JSON.parse(stored));
        return;
      }
      throw new Error("Invalid email or password");
    },
    [persistUser]
  );

  const signup = useCallback(
    async (data: SignupData) => {
      const newUser: User = {
        id: `user-${Date.now()}`,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        username: data.username,
        role: data.role,
        companyName: data.companyName,
      };
      await AsyncStorage.setItem(
        `buildflow_account_${data.email}`,
        JSON.stringify(newUser)
      );
      await persistUser(newUser);
    },
    [persistUser]
  );

  const loginAsDemo = useCallback(
    async (role: UserRole) => {
      await persistUser(DEMO_USERS[role]);
    },
    [persistUser]
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem("buildflow_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, signup, logout, loginAsDemo }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
