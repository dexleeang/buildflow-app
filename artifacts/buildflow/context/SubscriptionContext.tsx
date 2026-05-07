import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, safeJson } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export type SubStatus = "free" | "active" | "past_due" | "cancelled";
export type SubTier = "builder" | "contractor_basic" | "contractor_pro" | null;

export interface PaymentItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  description: string | null;
  createdAt: string;
}

export interface SubscriptionData {
  status: SubStatus;
  tier: SubTier;
  currentPeriodEnd: string | null;
  paymentHistory: PaymentItem[];
}

interface SubscriptionContextValue {
  subscription: SubscriptionData | null;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetch = useCallback(async () => {
    if (!user || user.role === "client") {
      setSubscription({ status: "free", tier: null, currentPeriodEnd: null, paymentHistory: [] });
      return;
    }
    setIsLoading(true);
    try {
      const res = await apiFetch("/subscriptions/status");
      if (res.ok) {
        const data = await safeJson<SubscriptionData>(res);
        setSubscription(data);
      } else {
        setSubscription({ status: "free", tier: null, currentPeriodEnd: null, paymentHistory: [] });
      }
    } catch {
      setSubscription({ status: "free", tier: null, currentPeriodEnd: null, paymentHistory: [] });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (user) {
      fetch();
    } else {
      setSubscription(null);
    }
  }, [user?.id, fetch]);

  return (
    <SubscriptionContext.Provider value={{ subscription, isLoading, refetch: fetch }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error("useSubscription must be used inside SubscriptionProvider");
  return ctx;
}
