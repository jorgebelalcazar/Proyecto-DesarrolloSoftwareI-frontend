import { z } from "zod";

/**
 * Construye el esquema Zod estricto para el formulario de arbitraje (HU-28.2b).
 * Valida puntajes enteros dentro de [0, puntaje_maximo] por criterio,
 * observaciones obligatorias y decisión explícita (ACEPTADO / RECHAZADO).
 */
export function buildReviewEvaluationSchema(criterios = []) {
  const scoresShape = {};

  criterios.forEach((criterio) => {
    const key = String(criterio.id);
    const maxScore = Number(criterio.puntaje_maximo);

    scoresShape[key] = z
      .string()
      .trim()
      .min(1, "Ingresa un puntaje para este criterio.")
      .refine((val) => /^\d+$/.test(val), {
        message: "El puntaje debe ser un número entero.",
      })
      .refine(
        (val) => {
          const num = Number(val);
          return num >= 0 && num <= maxScore;
        },
        {
          message: `El puntaje debe estar entre 0 y ${maxScore}.`,
        }
      );
  });

  return z.object({
    scores: z.object(scoresShape),
    comentarios: z
      .string()
      .trim()
      .min(10, "Escribe al menos 10 caracteres de retroalimentación para el autor."),
    decision: z.enum(["ACEPTADO", "RECHAZADO"], {
      errorMap: () => ({ message: "Selecciona un veredicto (Aceptado o Rechazado)." }),
    }),
  });
}