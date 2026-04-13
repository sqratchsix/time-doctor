import { ImageSourcePropType } from "react-native";
import { BackgroundImageId } from "@/context/AppContext";

type BackgroundOption = {
  id: BackgroundImageId;
  label: string;
  source: ImageSourcePropType | null;
  width: number;
  height: number;
};

export const BACKGROUNDS: BackgroundOption[] = [
  {
    id: "none",
    label: "None",
    source: null,
    width: 0,
    height: 0,
  },
  {
    id: "bg1",
    label: "Time Dreamer",
    source: require("../assets/images/bg1.png") as ImageSourcePropType,
    width: 1024,
    height: 1024,
  },
];

export function getBackground(id: BackgroundImageId): BackgroundOption {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}
