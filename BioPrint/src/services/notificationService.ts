import Constants from "expo-constants";
import { Platform } from "react-native";
import { triggerInAppNotification } from "../context/NotificationContext";

type NotificationsModule = typeof import("expo-notifications");
let cachedNotifications: NotificationsModule | null | undefined;
let handlerConfigured = false;

/**
 * Lazily loads expo-notifications only when supported.
 * Skips Android in Expo Go (SDK 53+ removed Android remote notifications from Expo Go).
 */
const getNotificationsModule = (): NotificationsModule | null => {
  if (cachedNotifications !== undefined) return cachedNotifications;
  if (Platform.OS === "web") {
    cachedNotifications = null;
    return null;
  }

  const isExpoGo =
    Constants.executionEnvironment === "storeClient" ||
    Constants.appOwnership === "expo";

  if (Platform.OS === "android" && isExpoGo) {
    cachedNotifications = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-notifications") as NotificationsModule;
    if (!handlerConfigured && mod?.setNotificationHandler) {
      mod.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      handlerConfigured = true;
    }
    cachedNotifications = mod;
    return mod;
  } catch {
    cachedNotifications = null;
    return null;
  }
};

/**
 * Requests permissions for push/local notifications
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") {
        return true;
      }
      const permission = await Notification.requestPermission();
      return permission === "granted";
    }
    return false;
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) return false;

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return false;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#00E5FF",
      });
    }

    return true;
  } catch (error) {
    console.log("Error requesting notification permissions:", error);
    return false;
  }
};

/**
 * Triggers a local notification when an AI fingerprint scan completes
 */
export const sendScanCompleteNotification = async (
  bloodGroup: string,
  confidence?: number | string
) => {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;

  try {
    const numConfidence =
      typeof confidence === "string" ? parseFloat(confidence) : confidence;
    const formattedConf = numConfidence
      ? numConfidence <= 1
        ? `${(numConfidence * 100).toFixed(0)}%`
        : `${numConfidence}%`
      : "";

    const title = "BioPrint AI — Scan Complete 🩸";
    const body = `Predicted Blood Group: ${bloodGroup}${
      formattedConf ? ` (${formattedConf} confidence)` : ""
    }`;

    // Always trigger visual in-app banner
    triggerInAppNotification(title, body);

    // Trigger Web browser system notification if supported
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && "Notification" in window) {
        let perm = Notification.permission;
        if (perm === "default") {
          perm = await Notification.requestPermission();
        }
        if (perm === "granted") {
          new Notification(title, { body });
        }
      }
      return;
    }

    // Trigger Mobile system notification
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { bloodGroup },
        sound: true,
      },
      trigger: null,
    });
  } catch (error) {
    console.log("Notification Error:", error);
  }
};

/**
 * Sends a test notification to verify functionality
 */
export const sendTestNotification = async (): Promise<boolean> => {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;

  try {
    const title = "BioPrint AI Notifications Active 🔔";
    const body = "You will receive alerts when your fingerprint scan predictions are ready.";

    // Always trigger visual in-app banner
    triggerInAppNotification(title, body);

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && "Notification" in window) {
        let perm = Notification.permission;
        if (perm === "default") {
          perm = await Notification.requestPermission();
        }
        if (perm === "granted") {
          new Notification(title, { body });
          return true;
        }
      }
      return true;
    }

    const Notifications = getNotificationsModule();
    if (Notifications) {
      const hasPermission = await requestNotificationPermissions();
      if (hasPermission) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: true,
          },
          trigger: null,
        });
      }
    }

    return true;
  } catch (error) {
    console.log("Test Notification Error:", error);
    return false;
  }
};
