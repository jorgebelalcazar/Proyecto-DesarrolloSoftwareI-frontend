import { apiClient } from "./authService";

const ASSIGNMENTS_ENDPOINT = "/api/revisiones/mis-asignaciones/";
const VIGENTE_CONFERENCE_ENDPOINT = "/api/conferencias/vigente/";

/** Obtiene exclusivamente las revisiones del jurado autenticado. */
export async function getMyReviewAssignments({ page = 1, status = "PENDIENTE" } = {}) {
  const { data } = await apiClient.get(ASSIGNMENTS_ENDPOINT, {
    params: { page, estado: status || undefined },
  });

  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }

  return {
    count: Number(data?.count || 0),
    next: data?.next || null,
    previous: data?.previous || null,
    results: Array.isArray(data?.results) ? data.results : [],
  };
}

/** Obtiene la conferencia vigente y los criterios configurados de su rúbrica (HU-28.2a). */
export async function getActiveConferenceRubric() {
  const { data: conferencia } = await apiClient.get(VIGENTE_CONFERENCE_ENDPOINT);

  // Si ya vienen embebidos en /vigente/, los usamos directamente
  if (Array.isArray(conferencia?.criterios) && conferencia.criterios.length > 0) {
    return conferencia;
  }

  // Si no, consultamos GET /api/conferencias/{id}/criterios/ (HU-22.2)
  const { data: rubricaData } = await apiClient.get(
    `/api/conferencias/${conferencia.id}/criterios/`
  );

  const criterios = Array.isArray(rubricaData)
    ? rubricaData
    : Array.isArray(rubricaData?.criterios)
    ? rubricaData.criterios
    : Array.isArray(rubricaData?.results)
    ? rubricaData.results
    : [];

  return {
    ...conferencia,
    criterios,
  };
}