import { apiClient } from "./authService";

const GENERATE_AGENDA_ENDPOINT =
  import.meta.env.VITE_GENERATE_AGENDA_ENDPOINT || "/api/agenda/generar-ia/";
// Ruta del back-end: PATCH /api/agenda/publicar/ (HU-38).
const PUBLISH_AGENDA_ENDPOINT =
  import.meta.env.VITE_PUBLICAR_AGENDA_ENDPOINT || "/api/agenda/publicar/";

export async function generateIntelligentAgenda() {
  const response = await apiClient.post(GENERATE_AGENDA_ENDPOINT, {});
  return response.data;
}

/** Consulta el estado oficial de la agenda de la conferencia vigente. */
export async function getAgendaPublicationStatus() {
  const { data } = await apiClient.get("/api/conferencias/vigente/");
  if (typeof data?.agenda_publicada !== "boolean") {
    throw new Error("La conferencia no informó el estado de publicación de la agenda.");
  }
  return data.agenda_publicada;
}

/** Solicita la publicación con el rol activo que aplica el interceptor de Axios. */
export async function publishAgenda() {
  const { data } = await apiClient.patch(PUBLISH_AGENDA_ENDPOINT, undefined, {
    headers: { "X-Rol-Activo": "COMITE" },
  });
  return data;
}