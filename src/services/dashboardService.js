import { apiClient } from "./authService.js";

export async function fetchAdminDashboard({ conferenciaId, activeRole, signal } = {}) {
  const params = {};
  if (conferenciaId) params.conferencia = conferenciaId;

  const { data } = await apiClient.get("/api/dashboard/admin/", {
    params,
    signal,
    headers: activeRole ? { "X-Rol-Activo": activeRole } : undefined,
  });
  return data;
}

export async function fetchComiteDashboard({ conferenciaId, activeRole, signal } = {}) {
  const params = {};
  if (conferenciaId) params.conferencia = conferenciaId;

  const { data } = await apiClient.get("/api/dashboard/comite/", {
    params,
    signal,
    headers: activeRole ? { "X-Rol-Activo": activeRole } : undefined,
  });
  return data;
}
/**
 * Ediciones para el filtro de los dashboards (HU-44): [{ id, nombre }, ...],
 * de la más reciente a la más antigua (GET /api/conferencias/).
 */
export async function fetchConferenceOptions({ signal } = {}) {
  const { data } = await apiClient.get("/api/conferencias/", { signal });
  const lista = Array.isArray(data) ? data : data?.results || [];
  return lista.map(({ id, nombre }) => ({ id, nombre }));
}
