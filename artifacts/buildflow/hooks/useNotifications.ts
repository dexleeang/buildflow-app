import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const PERM_ASKED_KEY = "@buildflow_notif_asked";
const BANNER_DISMISSED_KEY = "@buildflow_notif_banner_dismissed";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function useNotifications() {
  const [permissionStatus, setPermissionStatus] = useState<"unknown" | "granted" | "denied">("unknown");
  const [showBanner, setShowBanner] = useState(false);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    requestPermissions();
    responseListener.current = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => responseListener.current?.remove();
  }, []);

  async function requestPermissions() {
    if (Platform.OS === "web") {
      setPermissionStatus("granted");
      return;
    }
    const [alreadyAsked, dismissed] = await Promise.all([
      AsyncStorage.getItem(PERM_ASKED_KEY),
      AsyncStorage.getItem(BANNER_DISMISSED_KEY),
    ]);
    if (dismissed === "1") {
      setPermissionStatus("denied");
      return;
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === "granted") {
      setPermissionStatus("granted");
      return;
    }
    if (alreadyAsked === "1" && (existing as string) !== "granted") {
      setPermissionStatus("denied");
      setShowBanner(true);
      return;
    }
    await AsyncStorage.setItem(PERM_ASKED_KEY, "1");
    const { status } = await Notifications.requestPermissionsAsync();
    if (status === "granted") {
      setPermissionStatus("granted");
    } else {
      setPermissionStatus("denied");
      setShowBanner(true);
    }
  }

  function handleResponse(response: Notifications.NotificationResponse) {
    const data = response.notification.request.content.data as Record<string, string>;
    if (!data?.screen) return;
    setTimeout(() => {
      router.push(data.screen as any);
    }, 300);
  }

  async function scheduleNotification(opts: {
    title: string;
    body: string;
    screen: string;
  }) {
    try {
      if (Platform.OS === "web") return;
      if (permissionStatus !== "granted") return;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: opts.title,
          body: opts.body,
          data: { screen: opts.screen },
        },
        trigger: null,
      });
    } catch (_) {}
  }

  async function dismissBanner() {
    setShowBanner(false);
    await AsyncStorage.setItem(BANNER_DISMISSED_KEY, "1");
  }

  return {
    permissionStatus,
    showBanner,
    dismissBanner,
    scheduleNotification,
  };
}
