import { apiClient } from "./authService";

const ROOMS_ENDPOINT = import.meta.env.VITE_ROOMS_ENDPOINT || "/api/salas/";
const SCHEDULE_ENDPOINT = import.meta.env.VITE_SCHEDULE_ENDPOINT || "/api/jornadas-config/";

export const DIAS_SEMANA_BASE = [
  { dia: "LUNES", label: "Lunes", activo: true, hora_inicio: "08:00", hora_fin: "18:00", duracion_bloque: 20 },
  { dia: "MARTES", label: "Martes", activo: true, hora_inicio: "08:00", hora_fin: "18:00", duracion_bloque: 20 },
  { dia: "MIERCOLES", label: "Miércoles", activo: true, hora_inicio: "08:00", hora_fin: "18:00", duracion_bloque: 20 },
  { dia: "JUEVES", label: "Jueves", activo: true, hora_inicio: "08:00", hora_fin: "18:00", duracion_bloque: 20 },
  { dia: "VIERNES", label: "Viernes", activo: true, hora_inicio: "08:00", hora_fin: "17:00", duracion_bloque: 20 },
];

export async function getRooms() {
  const response = await apiClient.get(ROOMS_ENDPOINT);
  return Array.isArray(response.data) ? response.data : response.data.results || [];
}

export async function createRoom(payload) {
  const response = await apiClient.post(ROOMS_ENDPOINT, payload);
  return response.data;
}

export async function deleteRoom(roomId) {
  await apiClient.delete(`${ROOMS_ENDPOINT}${roomId}/`);
}

export async function getWeeklySchedule() {
  const response = await apiClient.get(SCHEDULE_ENDPOINT);
  return Array.isArray(response.data) ? response.data : response.data.results || [];
}

export async function saveWeeklySchedule(schedulePayload) {
  const response = await apiClient.put(SCHEDULE_ENDPOINT, { jornadas: schedulePayload });
  return response.data;
}