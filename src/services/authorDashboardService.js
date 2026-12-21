import { apiClient } from "./authService";

/** Indicadores personales calculados por el dashboard del Autor. */
export async function fetchAuthorDashboard({ conferenciaId, signal } = {}) {
  const params = conferenciaId ? { conferencia: conferenciaId } : {};
  const { data } = await apiClient.get("/api/dashboard/autor/", { params, signal });
  return data;
}
