/**
 * Entrar: correo y contraseña. Las cuentas las crea quien administra con
 * `npm run usuario`; aquí no hay registro ni recuperación de contraseña.
 */

import { loginSchema, useAuth, type LoginForm } from "@titivox-edu/core";
import { Button, FormField, Input, PasswordInput, colors, fontSize, spacing } from "@titivox-edu/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { ArrowRightEndOnRectangleIcon } from "react-native-heroicons/outline";
import { aplicarErroresDeServidor } from "../formularios";
import { MensajeGeneral, PantallaDeAcceso } from "./acceso";

export function LoginScreen() {
  const { login } = useAuth();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(datos: LoginForm) {
    try {
      await login(datos.email, datos.password);
    } catch (e) {
      aplicarErroresDeServidor(e, setError, ["email", "password"], "No se pudo iniciar sesión.");
    }
  }

  return (
    <PantallaDeAcceso titulo="Iniciar sesión">
      <FormField label="Correo electrónico" error={errors.email?.message} required>
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={!!errors.email}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="tu@correo.com"
              autoFocus
            />
          )}
        />
      </FormField>

      <FormField label="Contraseña" error={errors.password?.message} required>
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <PasswordInput
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={!!errors.password}
              autoComplete="current-password"
              placeholder="Tu contraseña"
              onSubmitEditing={handleSubmit(onSubmit)}
            />
          )}
        />
      </FormField>

      <MensajeGeneral mensaje={errors.root?.message} />
      <Button
        label="Entrar"
        Icono={ArrowRightEndOnRectangleIcon}
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
        tamano="grande"
        bloque
      />

      <Text style={styles.ayuda}>
        Si no tienes cuenta u olvidaste la contraseña, pídela a quien administra Titivox Edu.
      </Text>
    </PantallaDeAcceso>
  );
}

const styles = StyleSheet.create({
  ayuda: { fontSize: fontSize.sm, color: colors.textMuted, textAlign: "center", marginTop: spacing.sm },
});
