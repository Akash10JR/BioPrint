import React, { useEffect, useRef } from "react";

import {
  View,
  Text,
  Animated,
  Easing,
} from "react-native";

export default function LoadingScreen({ navigation }: any) {

  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {

    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    const timer = setTimeout(() => {

      navigation.replace("Result", {
        bloodGroup: "O+",
        confidence: "94%",
      });

    }, 4000);

    return () => clearTimeout(timer);

  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0F172A",
        justifyContent: "center",
        alignItems: "center",
      }}
    >

      <Animated.View
        style={{
          width: 180,
          height: 180,
          borderRadius: 90,
          borderWidth: 6,
          borderColor: "#00E5FF",
          borderTopColor: "transparent",
          transform: [{ rotate: spin }],
        }}
      />

      <Text
        style={{
          color: "white",
          fontSize: 30,
          fontWeight: "bold",
          marginTop: 50,
        }}
      >
        AI Processing...
      </Text>

      <Text
        style={{
          color: "#888",
          marginTop: 15,
          fontSize: 16,
        }}
      >
        Analyzing fingerprint patterns
      </Text>

    </View>
  );
}