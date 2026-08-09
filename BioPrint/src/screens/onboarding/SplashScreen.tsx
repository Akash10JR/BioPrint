import React, {
  useEffect,
  useRef,
} from "react";

import {
  View,
  Text,
  Animated,
  Image,
} from "react-native";

export default function SplashScreen({ navigation }: any) {

  const fadeAnim = useRef(
    new Animated.Value(0)
  ).current;

  const scaleAnim = useRef(
    new Animated.Value(0.8)
  ).current;

  useEffect(() => {

    Animated.parallel([

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      }),

      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),

    ]).start();

    setTimeout(() => {
      navigation.replace("Onboarding");
    }, 2500);

  }, []);

  return (

    <View
      style={{
        flex: 1,
        backgroundColor: "#0F172A",
        justifyContent: "center",
        alignItems: "center",
      }}
    >

      <Animated.Image
        source={require("../../assets/app-logo.png")}
        style={{
          width: 180,
          height: 180,
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}
        resizeMode="contain"
      />

      <Animated.Text
        style={{
          color: "#00E5FF",
          fontSize: 42,
          fontWeight: "bold",
          marginTop: 25,
          opacity: fadeAnim,
        }}
      >
        BioPrint
      </Animated.Text>

      <Animated.Text
        style={{
          color: "#94A3B8",
          fontSize: 16,
          marginTop: 12,
          opacity: fadeAnim,
        }}
      >
        AI Blood Group Detection
      </Animated.Text>

    </View>

  );
}