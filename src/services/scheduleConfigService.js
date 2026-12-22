import { apiClient } from "./authService";

/**
 * Servicios de "Salas y franjas" (HU-35).
 *
 * En el back-end, las salas y la jornada pertenecen a la edición VIGENTE:
 *   - Salas:   GET y POST /api/salas/ (ADMIN o COMITE). No se eliminan:
 *              las presentaciones de la agenda dependen de ellas.
 *   - Jornada: campos de la conferencia (misma jornada para todos los días
 *              del evento). Se lee con GET /api/conferencias/vigente/ y se
 *              guarda con PATCH /api/conferencias/{id}/.
 */

const ROOMS_ENDPOINT = import.meta.env.VITE_ROOMS_ENDPOINT || "/api/salas/";
const CURRENT_CONFERENCE_ENDPOINT = "/api/conferencias/vigente/";

/** Campos de la jornada que se editan en esta pantalla. */
export const CAMPOS_JORNADA = [
  "hora_inicio_jornada",
  "inicio_almuerzo",
  "fin_almuerzo",
  "hora_fin_jornada",
  "duracion_presentacion_min",
];

/** Salas de la edición vigente. Acepta la respuesta con o sin paginación. */
export async function getRooms() {
  const { data } = await apiClient.get(ROOMS_ENDPOINT);
  return Array.isArray(data) ? data : data?.results || [];
}

/**
 * Crea una sala en la edición vigente.
 * @param {{nombre: string, capacidad: number, enlace_virtual?: string}} payload
 */
export async function createRoom(payload) {
  const { data } = await apiClient.post(ROOMS_ENDPOINT, payload);
  return data;
}

/**
 * Edición vigente, con su jornada y las franjas que calcula el back.
 * Devuelve null si no hay ninguna edición vigente (404).
 */
export async function getCurrentConference() {
  try {
    const { data } = await apiClient.get(CURRENT_CONFERENCE_ENDPOINT);
    return data;
  } catch (error) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
}

/**
 * Guarda la jornada de la edición. Envía solo los campos de la jornada
 * (PATCH) y devuelve la conferencia actualizada, con las franjas nuevas.
 */
export async function saveConferenceSchedule(conferenceId, jornada) {
  const payload = Object.fromEntries(CAMPOS_JORNADA.map((campo) => [campo, jornada[campo]]));
  const { data } = await apiClient.patch(`/api/conferencias/${conferenceId}/`, payload);
  return data;
}
