/**
 * Mensajes de error del back-end (Django REST Framework) para la pantalla.
 *
 * DRF responde de dos formas:
 *   - {"detail": "Mensaje general."}
 *   - {"campo": ["Mensaje del campo."], ...}
 * Sin "response" (red caída o tiempo de espera agotado), no hubo respuesta.
 */

/**
 * Traduce un error de axios a { general, campos }: "general" para "detail" o
 * la falta de conexión, y "campos" con el primer mensaje de cada campo.
 */
export function mensajesDelBack(error, mensajePorDefecto) {
  if (!error?.response) {
    return {
      general: "No fue posible conectar con el servidor. Intenta de nuevo en un momento.",
      campos: {},
    };
  }
  const data = error.response.data || {};
  const campos = {};
  Object.entries(data).forEach(([campo, valor]) => {
    if (campo !== "detail") campos[campo] = Array.isArray(valor) ? valor[0] : String(valor);
  });
  const general =
    typeof data.detail === "string"
      ? data.detail
      : Object.keys(campos).length === 0
        ? mensajePorDefecto
        : "";
  return { general, campos };
}

