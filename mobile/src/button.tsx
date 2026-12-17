import { Pressable, Text } from "react-native";
import { ui } from "./common";

type Props = { label: string; onPress: () => void; outline?: boolean; disabled?: boolean };

export function Button({ label, onPress, outline, disabled }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => [ui.button, outline && ui.outline, (pressed || disabled) && ui.off]}>
      <Text style={[ui.buttonText, outline && ui.outlineText]}>{label}</Text>
    </Pressable>
  );
}
