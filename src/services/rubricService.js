import { apiClient } from "./authService";

/**
 * Consulta la rúbrica configurada para una edición de conferencia (HU-22.2).
 * Devuelve { conferencia, puntaje_total, criterios }.
 */
export async function getConferenceRubric(conferenciaId) {
  const { data } = await apiClient.get(`/api/conferencias/${conferenciaId}/criterios/`);
  return {
    conferencia: data?.conferencia ?? conferenciaId,
    puntaje_total: Number(data?.puntaje_total || 0),
    criterios: Array.isArray(data?.criterios) ? data.criterios : [],
  };
}

/**
 * Reemplaza la lista completa de criterios de la rúbrica (HU-22.2).
 * Solo permitido mientras la postulación de la conferencia siga abierta.
 */
export async function saveConferenceRubric(conferenciaId, criterios) {
  const payload = {
    criterios: criterios.map((item) => ({
      nombre: String(item.nombre || "").trim(),
      descripcion: String(item.descripcion || "").trim(),
      puntaje_maximo: Number(item.puntaje_maximo),
    })),
  };

  const { data } = await apiClient.put(
    `/api/conferencias/${conferenciaId}/criterios/`,
    payload
  );

  return {
    conferencia: data?.conferencia ?? conferenciaId,
    puntaje_total: Number(data?.puntaje_total || 0),
    criterios: Array.isArray(data?.criterios) ? data.criterios : [],
  };
}