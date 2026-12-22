import { z } from "zod";
import { ROLES } from "@/modules/auth/permissions";

export const roleNameSchema = z.enum(ROLES);

export const createUserSchema = z
  .object({
    name: z.string().trim().min(2, "Ingrese el nombre completo.").max(120),
    email: z
      .email("Ingrese un correo electrónico válido.")
      .transform((value) => value.trim().toLowerCase()),
    username: z
      .union([
        z.literal(""),
        z
          .string()
          .trim()
          .regex(
            /^[A-Za-z0-9._-]{2,40}$/,
            "El usuario debe tener entre 2 y 40 caracteres (letras, números, punto, guion o guion bajo).",
          ),
      ])
      .optional()
      .transform((value) => (value ? value : null)),
    password: z.string().min(12, "La contraseña debe tener al menos 12 caracteres.").max(128),
    passwordConfirm: z.string(),
    roles: z.array(roleNameSchema).min(1, "Asigne al menos un rol."),
  })
  .refine((value) => value.password === value.passwordConfirm, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const setRolesSchema = z.object({
  roles: z.array(roleNameSchema),
});

export type SetRolesInput = z.infer<typeof setRolesSchema>;

const temporaryPasswordSchema = z
  .string()
  .min(12, "La contraseña temporal debe tener al menos 12 caracteres.")
  .max(128);

export const reactivateUserSchema = z
  .object({
    reason: z.string().trim().min(5, "Ingrese un motivo de reactivación.").max(500),
    roles: z.array(roleNameSchema),
    deactivationBySecurity: z.boolean(),
    temporaryPassword: temporaryPasswordSchema.optional(),
    temporaryPasswordConfirm: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.deactivationBySecurity && !value.temporaryPassword) {
      ctx.addIssue({
        code: "custom",
        message: "La contraseña temporal es obligatoria cuando la desactivación fue por seguridad.",
        path: ["temporaryPassword"],
      });
    }
    if (value.temporaryPassword && value.temporaryPassword !== value.temporaryPasswordConfirm) {
      ctx.addIssue({
        code: "custom",
        message: "Las contraseñas temporales no coinciden.",
        path: ["temporaryPasswordConfirm"],
      });
    }
  });

export type ReactivateUserInput = z.infer<typeof reactivateUserSchema>;

export const changePasswordSchema = z
  .object({
    password: z.string().min(12, "La contraseña debe tener al menos 12 caracteres.").max(128),
    passwordConfirm: z.string(),
  })
  .refine((value) => value.password === value.passwordConfirm, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirm"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
