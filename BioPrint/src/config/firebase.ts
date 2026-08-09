import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC7YeWXYnWtJro4AvNtZ5aZVw7Q9SwfN08",
  authDomain: "bioprint-b2573.firebaseapp.com",
  projectId: "bioprint-b2573",
  storageBucket: "bioprint-b2573.firebasestorage.app",
  messagingSenderId: "950301221280",
  appId: "1:950301221280:web:d925dec5d9c482f03984c5",
  measurementId: "G-F82MF9QB44",
};

// Singleton guard — prevents re-initialization on hot reload
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage persistence on native (Expo Go + standalone APK)
// so the user stays logged in across app restarts.
const initAuth = () => {
  if (Platform.OS === "web") {
    return getAuth(app);
  }
  try {
    const { getReactNativePersistence } = require("firebase/auth");
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (_) {
    // Auth already initialized (hot reload) — return existing instance
    return getAuth(app);
  }
};

export const auth = initAuth();
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;