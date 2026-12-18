import { apiClient } from "./authService";

const AGENDA_ENDPOINT = import.meta.env.VITE_AGENDA_ENDPOINT || "/api/agenda/";

/** Consulta la agenda general con filtros combinables. */
export async function getGeneralAgenda({ dia, sala, linea_tematica, signal } = {}) {
  const params = {};
  if (dia) params.dia = dia;
  if (sala) params.sala = sala;
  if (linea_tematica) params.linea_tematica = linea_tematica;

  const { data } = await apiClient.get(AGENDA_ENDPOINT, { params, signal });
  if (Array.isArray(data)) return data;
  return data?.sesiones || data?.results || data?.agenda || [];
}
