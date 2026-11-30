import { apiClient } from "./authService";

const ASSIGNMENTS_ENDPOINT = "/api/revisiones/mis-asignaciones/";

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
