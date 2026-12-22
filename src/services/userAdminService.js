import { apiClient } from "./authService";

export async function getThematicLines() {
  const { data } = await apiClient.get("/api/lineas-tematicas/");
  return Array.isArray(data) ? data : data?.results || [];
}

export async function updateUserByAdmin(userId, payload) {
  const { data } = await apiClient.patch(`/api/usuarios/${userId}/`, payload);
  return data;
}

export async function deactivateUserByAdmin(userId) {
  const { data } = await apiClient.delete(`/api/usuarios/${userId}/`);
  return data;
}
