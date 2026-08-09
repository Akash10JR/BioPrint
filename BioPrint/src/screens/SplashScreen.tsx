import React, {
  useEffect,
  useRef,
} from "react";

import {
  View,
  Text,
  Animated,
  StyleSheet,
} from "react-native";

export default function SplashScreen({
  navigation,
}: any) {
  const fadeAnim = useRef(
    new Animated.Value(0)
  ).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      navigation.replace("Onboarding");
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Animated.Image
        source={require("../../assets/logo.png")}
        style={[
          styles.logo,
          { opacity: fadeAnim },
        ]}
      />

      <Animated.Text
        style={[
          styles.title,
          { opacity: fadeAnim },
        ]}
      >
        BioPrint AI
      </Animated.Text>

      <Text style={styles.subtitle}>
        Fingerprint Blood Group Prediction
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },

  logo: {
    width: 220,
    height: 220,
  },

  title: {
    color: "#ff2e63",
    fontSize: 36,
    fontWeight: "bold",
    marginTop: 20,
  },

  subtitle: {
    color: "#aaa",
    fontSize: 15,
    marginTop: 10,
  },
});