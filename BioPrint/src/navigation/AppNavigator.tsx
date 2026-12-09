import React from "react";

import {
  createNativeStackNavigator,
} from "@react-navigation/native-stack";

/* AUTH */

import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";

/* MAIN */

import BottomTabs from "./BottomTabs";

/* SCREENS */

import ResultScreen from "../screens/result/ResultScreen";
import CameraScreen from "../screens/scanner/CameraScreen";
import StaticInfoScreen from "../screens/settings/StaticInfoScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import ScanLoadingScreen from "../screens/scanner/ScanLoadingScreen";
import BDMSScreen from "../screens/donor/BDMSScreen";

const Stack =
  createNativeStackNavigator();

export default function AppNavigator() {

  return (

    <Stack.Navigator>

      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Signup"
        component={SignupScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Camera"
        component={CameraScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Main"
        component={BottomTabs}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Result"
        component={ResultScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="ScanLoading"
        component={ScanLoadingScreen}
        options={{ headerShown: false }}
      />
      
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />

      <Stack.Screen name="BDMS" component={BDMSScreen} options={{ headerShown: false }} />
      <Stack.Screen name="DonorHub" component={BDMSScreen} options={{ headerShown: false }} />

      <Stack.Screen name="HowToUse" component={StaticInfoScreen} options={{ headerShown: false }} />
      <Stack.Screen name="FAQ" component={StaticInfoScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Privacy" component={StaticInfoScreen} options={{ headerShown: false }} />
      <Stack.Screen name="About" component={StaticInfoScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Terms" component={StaticInfoScreen} options={{ headerShown: false }} />

    </Stack.Navigator>

  );
}