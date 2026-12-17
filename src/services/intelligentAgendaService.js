import { apiClient } from "./authService";

const GENERATE_AGENDA_ENDPOINT =
  import.meta.env.VITE_GENERATE_AGENDA_ENDPOINT || "/api/agenda/generar-ia/";

export async function generateIntelligentAgenda() {
  const response = await apiClient.post(GENERATE_AGENDA_ENDPOINT, {});
  return response.data;
}
