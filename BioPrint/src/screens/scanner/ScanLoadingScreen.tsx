import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Animated,
  Alert,
  Platform,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";

import { ThemeContext } from "../../context/ThemeContext";
import { auth } from "../../config/firebase";

import { predictBloodGroup, predictMultiFingerBloodGroup } from "../../services/aiService";
import { saveScanResult } from "../../services/scanService";
import { sendScanCompleteNotification } from "../../services/notificationService";

export default function ScanLoadingScreen({
  navigation,
  route,
}: any) {
  const { theme } =
    useContext(ThemeContext);

  const imageUri =
    route?.params?.imageUri || "";
  const imageUris: string[] | undefined =
    route?.params?.imageUris;

  const rotateAnim =
    useRef(new Animated.Value(0)).current;

  const [status, setStatus] =
    useState(
      "Preparing fingerprint image..."
    );

  useEffect(() => {
    Animated.loop(
      Animated.timing(
        rotateAnim,
        {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }
      )
    ).start();

    runPrediction();
  }, []);

  const runPrediction = async () => {
    try {
      setStatus(
        imageUris && imageUris.length > 1
          ? `Running ${imageUris.length}-Finger Consensus AI...`
          : "Sending image to AI model..."
      );

      const user = auth.currentUser;
      const prediction =
        imageUris && imageUris.length > 1
          ? await predictMultiFingerBloodGroup(
              imageUris,
              user ? user.uid : undefined
            )
          : await predictBloodGroup(
              imageUri,
              user ? user.uid : undefined
            );

      setStatus(
        "AI prediction completed..."
      );

      // Trigger local push notification for completion
      sendScanCompleteNotification(
        prediction.bloodGroup,
        prediction.confidence
      );

      // Save to history directly from frontend to guarantee it works in all environments
      if (user) {
        try {
          await saveScanResult(
            user.uid,
            prediction.bloodGroup,
            prediction.confidence,
            prediction.imageUrl || imageUri
          );
        } catch (dbError) {
          console.log("Failed to save to Firestore locally:", dbError);
        }
      }

      setTimeout(() => {
        navigation.replace(
          "Result",
          {
            imageUri,
            bloodGroup:
              prediction.bloodGroup,
            confidence:
              prediction.confidence,
            cloudImageUrl:
              prediction.imageUrl,
            biometricAnalysis:
              prediction.biometricAnalysis,
          }
        );
      }, 800);
    } catch (error: any) {
      const errorMessage =
        error?.message ||
        "Unable to process scan. Please ensure the server is running and try again.";

      console.error("[ScanLoadingScreen] Prediction caught error:", errorMessage);

      if (Platform.OS === "web") {
        if (typeof window !== "undefined" && window.alert) {
          window.alert(`Scan Analysis Error:\n\n${errorMessage}`);
        }
        navigation.goBack();
      } else {
        Alert.alert(
          "Scan Analysis Error",
          errorMessage,
          [
            {
              text: "OK",
              onPress: () => navigation.goBack(),
            },
          ]
        );
      }
    }
  };

  const rotate =
    rotateAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [
        "0deg",
        "360deg",
      ],
    });

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 30,
      }}
    >
      <Text
        style={{
          color: theme.text,
          fontSize: 34,
          fontWeight: "bold",
        }}
      >
        AI Processing
      </Text>

      <Text
        style={{
          color: theme.subText,
          marginTop: 14,
          textAlign: "center",
          lineHeight: 28,
          fontSize: 16,
        }}
      >
        Real CNN model is analyzing fingerprint patterns.
      </Text>

      <Animated.View
        style={{
          marginTop: 70,
          transform: [
            {
              rotate,
            },
          ],
        }}
      >
        <LinearGradient
          colors={[
            theme.primary,
            theme.secondary,
          ]}
          style={{
            width: 220,
            height: 220,
            borderRadius: 120,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 170,
              height: 170,
              borderRadius: 100,
              backgroundColor:
                theme.background,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: 80,
              }}
            >
              🧬
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>

      <Text
        style={{
          color: theme.primary,
          marginTop: 60,
          fontSize: 20,
          fontWeight: "bold",
        }}
      >
        Running ML Prediction...
      </Text>

      <Text
        style={{
          color: theme.subText,
          marginTop: 14,
          textAlign: "center",
          lineHeight: 28,
        }}
      >
        {status}
      </Text>
    </View>
  );
}