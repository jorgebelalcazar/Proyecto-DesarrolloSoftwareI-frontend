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
 * Esquema Zod para crear una sala (mismas reglas del back-end, HU-35).
 */
export const roomSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la sala debe tener al menos 2 caracteres.")
    .max(100, "El nombre de la sala no puede superar los 100 caracteres."),
  capacidad: z.coerce
    .number({ invalid_type_error: "Ingresa una capacidad numérica válida." })
    .int("La capacidad debe ser un número entero.")
    .min(1, "La capacidad debe ser de al menos 1 persona.")
    .max(10000, "La capacidad no puede superar 10000 personas."),
  enlace_virtual: z
    .string()
    .trim()
    .max(500, "El enlace no puede superar los 500 caracteres.")
    .refine((valor) => valor === "" || /^https?:\/\/\S+$/i.test(valor), {
      message: "Ingresa un enlace que empiece por http:// o https://.",
    })
    .optional(),
});

/** Duraciones de presentación que ofrece la pantalla (el back acepta de 5 a 240). */
export const DURACIONES_PRESENTACION = [15, 20, 30, 45, 60, 90, 120];

/**
 * Franjas de un bloque del día, igual que franjas_del_bloque del back-end:
 * los minutos que sobran al final no forman una franja.
 */
function franjasDelBloque(desde, hasta, duracion) {
  if (desde === null || hasta === null || !duracion || hasta <= desde) return 0;
  return Math.floor((hasta - desde) / duracion);
}

/**
 * Número de franjas por día de una jornada: mañana + tarde (HU-35).
 * Sirve para mostrar el resultado mientras se edita, antes de guardar.
 */
export function contarFranjas(jornada) {
  const duracion = Number(jornada.duracion_presentacion_min);
  return (
    franjasDelBloque(
      timeStringToMinutes(jornada.hora_inicio_jornada),
      timeStringToMinutes(jornada.inicio_almuerzo),
      duracion
    ) +
    franjasDelBloque(
      timeStringToMinutes(jornada.fin_almuerzo),
      timeStringToMinutes(jornada.hora_fin_jornada),
      duracion
    )
  );
}

const hora = (etiqueta) =>
  z.string().regex(TIME_24H_REGEX, `Escribe la ${etiqueta} en formato HH:mm.`);

/**
 * Esquema Zod de la jornada diaria del evento (HU-35, criterio 2).
 * Mismas reglas del back-end:
 *   hora_inicio_jornada < inicio_almuerzo < fin_almuerzo < hora_fin_jornada,
 *   duración de 5 a 240 minutos y al menos una franja en el día.
 */
export const jornadaSchema = z
  .object({
    hora_inicio_jornada: hora("hora de inicio"),
    inicio_almuerzo: hora("hora de inicio del almuerzo"),
    fin_almuerzo: hora("hora de fin del almuerzo"),
    hora_fin_jornada: hora("hora de fin"),
    duracion_presentacion_min: z.coerce
      .number()
      .int("La duración debe ser un número entero de minutos.")
      .min(5, "La duración debe ser de al menos 5 minutos.")
      .max(240, "La duración no puede superar 240 minutos."),
  })
  .superRefine((jornada, ctx) => {
    const [inicio, almuerzo, finAlmuerzo, fin] = [
      jornada.hora_inicio_jornada,
      jornada.inicio_almuerzo,
      jornada.fin_almuerzo,
      jornada.hora_fin_jornada,
    ].map(timeStringToMinutes);

    if (!(inicio < almuerzo)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["inicio_almuerzo"],
        message: "El almuerzo debe empezar después del inicio de la jornada.",
      });
    } else if (!(almuerzo < finAlmuerzo)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fin_almuerzo"],
        message: "El fin del almuerzo debe ser posterior a su inicio.",
      });
    } else if (!(finAlmuerzo < fin)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hora_fin_jornada"],
        message: "La jornada debe terminar después del almuerzo.",
      });
    } else if (contarFranjas(jornada) === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["duracion_presentacion_min"],
        message: "Con esa duración no cabe ninguna presentación en la jornada.",
      });
    }
  });
