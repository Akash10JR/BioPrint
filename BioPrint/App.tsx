import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  NavigationContainer,
} from "@react-navigation/native";

import AppNavigator from "./src/navigation/AppNavigator";

import ThemeProvider from "./src/context/ThemeContext";
import AuthProvider from "./src/context/AuthContext";
import NotificationProvider from "./src/context/NotificationContext";

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <NavigationContainer>
              <AppNavigator />
            </NavigationContainer>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}