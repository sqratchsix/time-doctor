import React from "react";
import {
  Dimensions,
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
} from "react-native";

const SCREEN = Dimensions.get("window");

type Props = {
  source: ImageSourcePropType;
  shade: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  imgWidth: number;
  imgHeight: number;
};

export function BackgroundImage({
  source,
  shade,
  scale,
  offsetX,
  offsetY,
  imgWidth,
  imgHeight,
}: Props) {
  const imgAspect = imgWidth && imgHeight ? imgWidth / imgHeight : 1;
  const scrAspect = SCREEN.width / SCREEN.height;
  const coverW =
    imgAspect > scrAspect ? SCREEN.height * imgAspect : SCREEN.width;
  const coverH =
    imgAspect > scrAspect ? SCREEN.height : SCREEN.width / imgAspect;

  const w = coverW * scale;
  const h = coverH * scale;

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      <Image
        source={source}
        style={{
          position: "absolute",
          width: w,
          height: h,
          left: (SCREEN.width - w) / 2 + offsetX,
          top: (SCREEN.height - h) / 2 + offsetY,
        }}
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
