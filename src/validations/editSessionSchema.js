import { z } from "zod";
import dayjs from "dayjs";

export const VALID_DAYS = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
];

const TIME_SLOT_REGEX = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Esquema Zod para validar la reasignación manual de una ponencia (HU-37.2b).
 */
export const editSessionSchema = z
  .object({
    presentationId: z.union([z.number(), z.string()]).optional(),
    dia: z.enum(VALID_DAYS, {
      errorMap: () => ({ message: "Selecciona un día válido (lunes a viernes)." }),
    }),
    sala_id: z
      .number({ invalid_type_error: "Debes seleccionar una sala." })
      .int()
      .positive("Debes seleccionar una sala válida."),
    bloque_horario: z
      .string()
      .trim()
      .regex(TIME_SLOT_REGEX, "Selecciona un bloque horario válido (HH:MM-HH:MM)."),
    fecha: z.string().optional(), // Opcional: formato YYYY-MM-DD si el backend la envía
  })
  .superRefine((data, ctx) => {
    const match = data.bloque_horario.match(TIME_SLOT_REGEX);
    if (!match) return;

    const [, startH, startM, endH, endM] = match;
    const startMinutes = Number(startH) * 60 + Number(startM);
    const endMinutes = Number(endH) * 60 + Number(endM);

    // 1. Validar que la hora de fin sea posterior a la de inicio
    if (endMinutes <= startMinutes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bloque_horario"],
        message: "La hora de finalización debe ser posterior a la de inicio.",
      });
    }

    // 2. Prevenir selección de bloques horarios pasados si existe una fecha concreta
    if (data.fecha) {
      const slotStart = dayjs(`${data.fecha} ${startH}:${startM}`, "YYYY-MM-DD HH:mm");
      if (slotStart.isValid() && slotStart.isBefore(dayjs())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bloque_horario"],
          message: "No puedes reasignar una ponencia a un bloque horario pasado.",
        });
      }
    }
  });

/**
 * Detecta choques en el cliente antes de enviar al Back-End:
 * - Choque de sala: otra ponencia ya ocupa la misma sala en el mismo día y bloque.
 * - Choque de ponente: el mismo ponente ya tiene otra ponencia en el mismo día y bloque.
 */
export function detectSessionConflicts({
  candidate,
  existingSessions = [],
  currentPresentation,
}) {
  const conflicts = [];
  if (!candidate?.dia || !candidate?.sala_id || !candidate?.bloque_horario) {
    return conflicts;
  }

  const candidateDay = candidate.dia.toLowerCase();
  const candidateRoomId = Number(candidate.sala_id);
  const candidateSlot = candidate.bloque_horario;
  const candidateSpeaker = (currentPresentation?.ponente || "").trim().toLowerCase();

  for (const session of existingSessions) {
    // Ignorar la misma ponencia que se está editando
    if (session.id === currentPresentation?.id) continue;

    const sessionDay = (session.dia || "").toLowerCase();
    const sessionRoomId = Number(session.sala_id ?? session.sala?.id);
    const sessionSlot = session.bloque_horario;
    const sessionSpeaker = (session.ponente || "").trim().toLowerCase();

    const sameTime = sessionDay === candidateDay && sessionSlot === candidateSlot;
    if (!sameTime) continue;

    if (sessionRoomId === candidateRoomId) {
      conflicts.push({
        type: "sala",
        message: `Choque de sala: "${session.titulo}" ya está programada en esta sala para el ${candidateDay} de ${candidateSlot}.`,
      });
    }

    if (candidateSpeaker && sessionSpeaker && candidateSpeaker === sessionSpeaker) {
      conflicts.push({
        type: "ponente",
        message: `Choque de ponente: ${currentPresentation.ponente} ya presenta "${session.titulo}" en ese mismo horario (${candidateDay}, ${candidateSlot}).`,
      });
    }
  }

  return conflicts;
}