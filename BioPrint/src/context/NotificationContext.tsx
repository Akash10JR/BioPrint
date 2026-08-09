import React, { createContext, useContext, useState, useRef } from "react";
import { View, Text, Animated, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";

interface NotificationData {
  title: string;
  body: string;
}

interface NotificationContextType {
  showNotification: (title: string, body: string) => void;
}

const NotificationContext = createContext<NotificationContextType>({
  showNotification: () => {},
});

export const useNotification = () => useContext(NotificationContext);

// Global listener for notificationService integration
let globalShowNotification: ((title: string, body: string) => void) | null = null;

export const triggerInAppNotification = (title: string, body: string) => {
  if (globalShowNotification) {
    globalShowNotification(title, body);
  }
};

export default function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notification, setNotification] = useState<NotificationData | null>(null);
  const [visible, setVisible] = useState(false);
  const translateY = useRef(new Animated.Value(-120)).current;

  const showNotification = (title: string, body: string) => {
    setNotification({ title, body });
    setVisible(true);

    Animated.spring(translateY, {
      toValue: Platform.OS === "web" ? 20 : 50,
      useNativeDriver: true,
      friction: 8,
      tension: 50,
    }).start();

    // Auto hide after 5 seconds
    setTimeout(() => {
      hideNotification();
    }, 5000);
  };

  const hideNotification = () => {
    Animated.timing(translateY, {
      toValue: -120,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      setNotification(null);
    });
  };

  globalShowNotification = showNotification;

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      {visible && notification && (
        <Animated.View
          style={[
            styles.bannerContainer,
            { transform: [{ translateY }] },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={hideNotification}
            style={styles.bannerInner}
          >
            <View style={styles.iconBadge}>
              <Feather name="bell" size={20} color="#00E5FF" />
            </View>

            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.titleText}>{notification.title}</Text>
              <Text style={styles.bodyText} numberOfLines={2}>
                {notification.body}
              </Text>
            </View>

            <TouchableOpacity onPress={hideNotification} style={{ padding: 4 }}>
              <Feather name="x" size={18} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      )}
    </NotificationContext.Provider>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: "absolute" as any,
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 99999,
    paddingHorizontal: 16,
  },
  bannerInner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.95)",
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "rgba(0, 229, 255, 0.3)",
    shadowColor: "#00E5FF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
    width: "100%",
    maxWidth: 500,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(0, 229, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  titleText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  bodyText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },
});
