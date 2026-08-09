import React, { useEffect, useRef, useState, useContext } from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ThemeContext } from "../../context/ThemeContext";

export default function CameraScreen({ navigation }: any) {
  const { theme } = useContext(ThemeContext);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [facing] = useState<"back" | "front">("back");

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
          justifyContent: "center",
          alignItems: "center",
          padding: 30,
        }}
      >
        <Text
          style={{
            color: theme.text,
            fontSize: 18,
            textAlign: "center",
            lineHeight: 30,
          }}
        >
          Camera permission is required to capture fingerprint images.
        </Text>
      </View>
    );
  }

  /* TAKE PHOTO */
  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync();
      navigation.navigate("Scanner", {
        capturedImage: photo.uri,
      });
    } catch (error) {
      Alert.alert("Error", "Failed to capture image.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {/* CAMERA */}
      <CameraView
        ref={cameraRef}
        style={{ flex: 1 }}
        facing={facing}
      >
        {/* OVERLAY */}
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: 50,
          }}
        >
          {/* SCAN AREA TARGET */}
          <View
            style={{
              width: 260,
              height: 260,
              borderWidth: 4,
              borderColor: "#00E5FF",
              borderRadius: 150,
              marginBottom: 60,
            }}
          />

          {/* CAPTURE BUTTON */}
          <TouchableOpacity
            onPress={takePicture}
            activeOpacity={0.8}
            style={{
              width: 85,
              height: 85,
              borderRadius: 50,
              backgroundColor: "#fff",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <View
              style={{
                width: 70,
                height: 70,
                borderRadius: 40,
                backgroundColor: "#00E5FF",
              }}
            />
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}