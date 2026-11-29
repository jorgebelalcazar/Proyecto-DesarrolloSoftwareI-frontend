import { z } from "zod";

const evaluatorItemSchema = z.object({
  id: z.number({
    required_error: "El identificador del evaluador es obligatorio.",
    invalid_type_error: "El identificador del evaluador debe ser numérico.",
  }),
  nombres: z.string().min(1, "El nombre del evaluador es obligatorio."),
  apellidos: z.string().min(1, "El apellido del evaluador es obligatorio."),
  correo: z.string().email("El correo del evaluador no es válido."),
  especialidad: z.any().optional(),
});

/**
 * HU-26.2b: Esquema Zod para validar que se seleccionen exactamente
 * 3 evaluadores distintos y sin conflicto de interés antes de enviar al servidor.
 */
export function createAssignEvaluatorsSchema({
  autorId = null,
  correosAutores = new Set(),
} = {}) {
  return z.object({
    evaluadores: z
      .array(evaluatorItemSchema)
      .length(3, "Debes seleccionar exactamente 3 evaluadores para conformar la terna.")
      .refine(
        (lista) => new Set(lista.map((ev) => ev.id)).size === lista.length,
        {
          message: "No se permiten evaluadores duplicados en la terna.",
        }
      )
      .refine(
        (lista) =>
          !lista.some(
            (ev) =>
              (autorId && ev.id === autorId) ||
              correosAutores.has((ev.correo || "").toLowerCase())
          ),
        {
          message:
            "Uno de los evaluadores seleccionados tiene conflicto de interés (es autor o coautor del artículo).",
        }
      ),
  });
}

/**
 * Función auxiliar para ejecutar la validación Zod y devolver el primer mensaje de error
 * o los datos limpios listos para enviar al endpoint PUT.
 */
export function validateAssignEvaluators(seleccionados, contexto = {}) {
  const schema = createAssignEvaluatorsSchema(contexto);
  const result = schema.safeParse({ evaluadores: seleccionados });

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message || "La selección de evaluadores no es válida.",
      ids: [],
    };
  }

  return {
    success: true,
    error: "",
    ids: result.data.evaluadores.map((ev) => ev.id),
  };
}