import { ImageSourcePropType } from "react-native";
import { BackgroundImageId } from "@/context/AppContext";

type BackgroundOption = {
  id: BackgroundImageId;
  label: string;
  source: ImageSourcePropType | null;
};

export const BACKGROUNDS: BackgroundOption[] = [
  {
    id: "none",
    label: "None",
    source: null,
  },
  {
    id: "bg1",
    label: "Time Dreamer",
    source: require("../assets/images/bg1.png") as ImageSourcePropType,
  },
];

export function getBackground(id: BackgroundImageId): BackgroundOption {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}
