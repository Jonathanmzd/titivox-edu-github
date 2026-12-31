/**
 * Estado de la sesión del estudiante.
 *
 * Entrar es correo y contraseña contra las cuentas publicadas; la sesión se
 * recuerda en el navegador hasta que se cierra. Si otra pestaña entra o sale,
 * ésta se entera: el avance siempre se anota en la cuenta que se ve.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi, CLAVE_SESION, type MeResponse } from "@titivox-edu/api";

export { ApiError } from "@titivox-edu/api";

export interface AuthContextValue {
  estudiante: MeResponse | null;
  autenticado: boolean;
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [estudiante, setEstudiante] = useState<MeResponse | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarEstudiante = useCallback(async () => {
    try {
      setEstudiante(await authApi.me());
    } catch {
      setEstudiante(null);
    }
  }, []);

  useEffect(() => {
    void cargarEstudiante().finally(() => setCargando(false));
    const alCambiarEnOtraPestana = (e: StorageEvent) => {
      if (e.key === CLAVE_SESION || e.key === null) void cargarEstudiante();
    };
    window.addEventListener("storage", alCambiarEnOtraPestana);
    return () => window.removeEventListener("storage", alCambiarEnOtraPestana);
  }, [cargarEstudiante]);

  const login = useCallback(
    async (email: string, password: string) => {
      await authApi.login(email, password);
      await cargarEstudiante();
    },
    [cargarEstudiante]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setEstudiante(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ estudiante, autenticado: estudiante !== null, cargando, login, logout }),
    [estudiante, cargando, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth() debe usarse dentro de <AuthProvider>");
  return ctx;
}
