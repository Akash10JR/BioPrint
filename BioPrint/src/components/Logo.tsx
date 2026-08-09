import React from "react";
import { Image, ImageStyle } from "react-native";

type Props = {
  style?: ImageStyle | Array<ImageStyle>;
};

export default function Logo({ style }: Props) {
  return (
    <Image
      source={require("../assets/app-logo.png")}
      style={[
        { width: 120, height: 120, alignSelf: "center", marginBottom: 25 },
        style,
      ]}
      resizeMode="contain"
    />
  );
}
