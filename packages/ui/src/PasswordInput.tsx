/** Campo de contraseña con botón de mostrar/ocultar. */

import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { EyeIcon, EyeSlashIcon } from "react-native-heroicons/outline";
import { Input, type InputProps } from "./Input";
import { colors, iconSize, spacing } from "./tokens";

export function PasswordInput(props: Readonly<InputProps>) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Input
        {...props}
        secureTextEntry={!visible}
        placeholder={props.placeholder ?? "Mínimo 8 caracteres"}
        style={[styles.input, props.style]}
      />
      <Pressable
        onPress={() => setVisible((v) => !v)}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
      >
        {visible ? (
          <EyeSlashIcon size={iconSize.md} color={colors.textMuted} />
        ) : (
          <EyeIcon size={iconSize.md} color={colors.textMuted} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    justifyContent: "center",
  },
  input: {
    paddingRight: 34,
  },
  toggle: {
    position: "absolute",
    right: spacing.md,
  },
});
