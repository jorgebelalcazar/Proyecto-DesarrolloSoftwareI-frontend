import { z } from "zod";

export const presentationApprovalSchema = z
  .object({
    decision: z.enum(["OTORGADO", "DENEGADO"], {
      error: "Selecciona si deseas otorgar o denegar el aval.",
    }),

    comentarios: z
      .string()
      .trim()
      .min(1, "Los comentarios son obligatorios.")
      .max(5000, "Los comentarios no pueden superar los 5000 caracteres."),
  })
  .strict();
