import Constants from "expo-constants";
import { Platform } from "react-native";

const getDevServerIP = () => {
  if (Platform.OS === "web") {
    return "localhost";
  }
  // @ts-ignore
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  const host = hostUri?.split(":")[0];
  return host || (Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1");
};

export const sendClientLog = async (logData: any) => {
  try {
    const ip = getDevServerIP();
    await fetch(`http://${ip}:8000/log`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(logData),
    });
  } catch (err) {
    console.log("Failed to send client log to server:", err);
  }
};
