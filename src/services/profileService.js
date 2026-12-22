import { apiClient } from "./authService";

export async function getMyProfile() {
  const { data } = await apiClient.get("/api/usuarios/mi-perfil/");
  return data;
}

export async function updateMyProfile(profileData) {
  const payload = {
    nombres: profileData.nombres.trim(),
    apellidos: profileData.apellidos.trim(),
    afiliacion: profileData.afiliacion.trim(),
    pais: profileData.pais.trim(),
  };

  const { data } = await apiClient.patch("/api/usuarios/mi-perfil/", payload);
  return data;
}
