/**
 * Coautores del artículo (HU-15): conversión entre lo que devuelve el
 * back-end y lo que usa el formulario, y mensajes de error por fila.
 *
 * Cada coautor es { nombre_completo, correo, afiliacion }. Los tres datos los
 * escribe el autor: el sistema no inventa correos ni afiliaciones.
 */

/** Coautores del artículo (respuesta del back) en el formato del formulario. */
export function coautoresDelArticulo(lista) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      nombre_completo: item.nombre_completo || item.nombre || "",
      correo: (item.correo || "").toLowerCase(),
      afiliacion: item.afiliacion || "",
    }))
    .filter((item) => item.nombre_completo && item.correo);
}

/** Coautores listos para enviar, en el orden de firma (la posición en la lista). */
export function coautoresParaEnviar(lista) {
  return (lista || []).map(({ nombre_completo, correo, afiliacion }) => ({
    nombre_completo: nombre_completo.trim(),
    correo: correo.trim().toLowerCase(),
    afiliacion: afiliacion.trim(),
  }));
}

/**
 * Primer mensaje de error de "coautores" en la respuesta del back.
 *
 * El back responde un texto ("Máximo 10 coautores.") o un error por fila:
 *   [{}, {"correo": ["Este correo ya está en la lista."]}]
 * En el segundo caso indica a qué coautor corresponde.
 */
export function errorDeCoautores(errores) {
  if (!errores) return null;
  if (typeof errores === "string") return errores;
  if (!Array.isArray(errores)) return null;
  if (typeof errores[0] === "string") return errores[0];

  for (let i = 0; i < errores.length; i += 1) {
    const fila = errores[i];
    if (fila && typeof fila === "object") {
      const mensajes = Object.values(fila).flat().filter(Boolean);
      if (mensajes.length > 0) return `Coautor ${i + 1}: ${mensajes[0]}`;
    }
  }
  return null;
}
