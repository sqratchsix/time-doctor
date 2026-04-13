import React from "react";
import { Image, ImageSourcePropType, StyleSheet, View } from "react-native";

type Props = {
  source: ImageSourcePropType;
  shade: number;
  scale: number;
  offsetX: number;
  offsetY: number;
};

export function BackgroundImage({ source, shade, scale, offsetX, offsetY }: Props) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      <Image
        source={source}
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { translateX: offsetX },
              { translateY: offsetY },
              { scale },
            ],
          },
        ]}
        resizeMode="cover"
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: `rgba(0,0,0,${shade})` },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    zIndex: 0,
  },
});
