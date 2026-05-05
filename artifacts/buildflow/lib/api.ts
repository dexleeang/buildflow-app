import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export const JWT_KEY = "buildflow_jwt";

function getApiBaseUrl(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) return `https://${domain}/api`;
  return "/api";
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await AsyncStorage.getItem(JWT_KEY);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${getApiBaseUrl()}${path}`, { ...options, headers });
  if (response.status === 401) {
    await AsyncStorage.removeItem(JWT_KEY);
    router.replace("/onboarding");
  }
  return response;
}

export async function storeToken(token: string): Promise<void> {
  await AsyncStorage.setItem(JWT_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(JWT_KEY);
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(JWT_KEY);
}
