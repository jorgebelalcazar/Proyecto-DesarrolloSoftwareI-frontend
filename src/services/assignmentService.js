import { apiClient } from "./authService";

const AUTOMATIC_ASSIGNMENT_ENDPOINT = "/api/revisiones/asignar-automatico/";

/** Ejecuta la propuesta automática de tres jurados por artículo. */
export async function runAutomaticAssignment() {
  const { data } = await apiClient.post(AUTOMATIC_ASSIGNMENT_ENDPOINT);
  return data;
}
