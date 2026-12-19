import { apiClient } from "./authService";

const AGENDA_ENDPOINT = import.meta.env.VITE_AGENDA_ENDPOINT || "/api/agenda/";

/** Consulta la agenda general con filtros combinables (HU-39). */
export async function getGeneralAgenda({ dia, sala, linea_tematica, signal } = {}) {
  const params = {};
  if (dia) params.dia = dia;
  if (sala) params.sala = sala;
  if (linea_tematica) params.linea_tematica = linea_tematica;

  const { data } = await apiClient.get(AGENDA_ENDPOINT, { params, signal });
  if (Array.isArray(data)) return data;
  return data?.sesiones || data?.results || data?.agenda || [];
}

/** Consulta la ficha pública de una ponencia (HU-40). */
export async function getPresentationDetail(presentationId, { signal } = {}) {
  const { data } = await apiClient.get(`${AGENDA_ENDPOINT}presentaciones/${presentationId}/`, { signal });
  return data;
}

/** Reasigna sala, fecha u horario de una ponencia (HU-37, solo COMITE). */
export async function updatePresentationSchedule(presentationId, payload) {
  const { data } = await apiClient.patch(`${AGENDA_ENDPOINT}presentaciones/${presentationId}/`, payload);
  return data;
}

/** Reasigna sala, fecha u horario de una sesión completa (HU-37, solo COMITE). */
export async function updateSessionSchedule(sessionId, payload) {
  const { data } = await apiClient.patch(`${AGENDA_ENDPOINT}sesiones/${sessionId}/`, payload);
  return data;
}