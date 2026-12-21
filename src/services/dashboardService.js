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