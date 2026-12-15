import { z } from "zod";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

export const COLOMBIA_TIMEZONE = "America/Bogota";

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Convierte "HH:mm" a minutos desde medianoche para comparaciones exactas.
 */
export function timeStringToMinutes(timeStr) {
  if (!timeStr || !TIME_24H_REGEX.test(timeStr)) return null;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Construye una instancia Day.js anclada a la zona horaria de Colombia (America/Bogota).
 */
export function parseTimeInColombia(timeStr) {
  const baseColombia = dayjs().tz(COLOMBIA_TIMEZONE);
  if (!timeStr || !TIME_24H_REGEX.test(timeStr)) return null;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return baseColombia.hour(hours).minute(minutes).second(0).millisecond(0);
}

/**
 * Formatea un valor Day.js / Date a "HH:mm" en hora Colombia.
 */
export function formatTimeInColombia(value) {
  if (!value) return "";
  const parsed = dayjs(value).tz(COLOMBIA_TIMEZONE);
  return parsed.isValid() ? parsed.format("HH:mm") : "";
}

/**
 * Genera el payload limpio con marcas de tiempo ISO-8601 en hora Colombia (-05:00)
 * para enviar al backend de Django (HU-35.1).
 */
export function buildColombiaSchedulePayload(scheduleList) {
  const updatedAtColombia = dayjs().tz(COLOMBIA_TIMEZONE).format(); // Ej: 2026-12-12T11:20:00-05:00

  return {
    zona_horaria: COLOMBIA_TIMEZONE,
    actualizado_en: updatedAtColombia,
    jornadas: scheduleList.map((day) => {
      const inicioCol = day.activo ? parseTimeInColombia(day.hora_inicio) : null;
      const finCol = day.activo ? parseTimeInColombia(day.hora_fin) : null;

      return {
        dia: day.dia,
        label: day.label,
        activo: Boolean(day.activo),
        hora_inicio: day.hora_inicio,
        hora_fin: day.hora_fin,
        hora_inicio_colombia: inicioCol ? inicioCol.format() : null,
        hora_fin_colombia: finCol ? finCol.format() : null,
        duracion_bloque: Number(day.duracion_bloque),
      };
    }),
  };
}

/**
 * Esquema Zod para validar la creación de una sala.
 */
export const roomSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la sala debe tener al menos 2 caracteres.")
    .max(80, "El nombre de la sala no puede superar los 80 caracteres."),
  capacidad: z.coerce
    .number({ invalid_type_error: "Ingresa una capacidad numérica válida." })
    .int("La capacidad debe ser un número entero.")
    .min(1, "La capacidad debe ser mayor a 0.")
    .max(2000, "La capacidad máxima permitida es 2000."),
  ubicacion: z
    .string()
    .trim()
    .max(120, "La ubicación o enlace no puede superar los 120 caracteres.")
    .optional(),
});

/**
 * Esquema Zod para validar cada día de la jornada laboral.
 */
const dayScheduleSchema = z
  .object({
    dia: z.enum(["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES"]),
    label: z.string(),
    activo: z.boolean(),
    hora_inicio: z.string().regex(TIME_24H_REGEX, "Formato de hora inicio inválido (HH:mm)."),
    hora_fin: z.string().regex(TIME_24H_REGEX, "Formato de hora fin inválido (HH:mm)."),
    duracion_bloque: z.coerce.number().int().min(10).max(180),
  })
  .superRefine((day, ctx) => {
    if (!day.activo) return;

    const startMin = timeStringToMinutes(day.hora_inicio);
    const endMin = timeStringToMinutes(day.hora_fin);

    if (startMin === null || endMin === null) return;

    if (endMin <= startMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hora_fin"],
        message: "La hora de fin debe ser posterior a la hora de inicio.",
      });
      return;
    }

    const totalMinutes = endMin - startMin;
    if (totalMinutes < day.duracion_bloque) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["duracion_bloque"],
        message: `El rango (${totalMinutes} min) es menor a la duración del bloque (${day.duracion_bloque} min).`,
      });
    }
  });

/**
 * Esquema Zod completo para la configuración semanal (Lunes a Viernes).
 */
export const weeklyScheduleSchema = z
  .array(dayScheduleSchema)
  .length(5, "La jornada debe contemplar exactamente los 5 días de lunes a viernes.")
  .refine((days) => days.some((d) => d.activo), {
    message: "Debe haber al menos un día habilitado en la jornada semanal.",
  });