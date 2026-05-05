import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export const JWT_KEY = "buildflow_jwt";

const FETCH_TIMEOUT_MS = 10_000;

export function getApiBaseUrl(): string {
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

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Request timed out. Please check your connection and try again.");
    }
    throw new Error("Connection failed. Please check your internet and try again.");
  }
  clearTimeout(timeoutId);

  if (response.status === 401) {
    await AsyncStorage.removeItem(JWT_KEY);
    router.replace("/onboarding");
  }
  return response;
}

/**
 * Parse JSON from a Response safely.
 * If the body is not valid JSON (e.g. an HTML error page), throws a human-readable error
 * instead of crashing with "Unexpected character: <".
 */
export async function safeJson<T = unknown>(response: Response): Promise<T> {
  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    console.error("[api] Non-JSON response:", text.slice(0, 300));
    throw new Error("Could not connect to server. Please check your connection and try again.");
  }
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
