/** Validación del formulario de entrada, con los mensajes en español. */

import { z } from "zod";

const obligatorio = "Este campo es obligatorio";

export const loginSchema = z.object({
  email: z.string().trim().min(1, obligatorio).email("El correo no es válido"),
  password: z.string().min(1, obligatorio),
});
export type LoginForm = z.infer<typeof loginSchema>;
