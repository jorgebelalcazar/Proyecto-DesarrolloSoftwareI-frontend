/**
 * Utilidades de fechas para la edición manual de la agenda (HU-37).
 */

// Días del evento en el orden de la semana (lunes = 0). Mismos códigos que
// usa el selector "Día de la conferencia" de EditSessionModal.
const DIAS_DE_LA_SEMANA = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

/**
 * Fecha del día elegido dentro de la misma semana de la ponencia.
 *
 * Ejemplo: la ponencia es el martes 2027-05-18 y se mueve al "jueves":
 * devuelve "2027-05-20". El back-end valida que sea un día del evento.
 *
 * Si falta la fecha o el día no se reconoce, devuelve la fecha original.
 */
export function fechaDelDia(fechaOriginal, diaElegido) {
  const indiceNuevo = DIAS_DE_LA_SEMANA.indexOf(String(diaElegido || "").toLowerCase());
  const partes = String(fechaOriginal || "").split("-").map(Number);
  if (indiceNuevo < 0 || partes.length !== 3 || partes.some(Number.isNaN)) {
    return fechaOriginal;
  }

  // En UTC para que la zona horaria del navegador no corra el día.
  const fecha = new Date(Date.UTC(partes[0], partes[1] - 1, partes[2]));
  const indiceActual = (fecha.getUTCDay() + 6) % 7; // getUTCDay: domingo = 0
  fecha.setUTCDate(fecha.getUTCDate() + (indiceNuevo - indiceActual));
  return fecha.toISOString().slice(0, 10);
}

/**
 * Franjas de la jornada (GET /api/conferencias/vigente/, campo "franjas")
 * convertidas en opciones para el selector de horario.
 */
export function opcionesDeFranjas(franjas) {
  if (!Array.isArray(franjas)) return [];
  return franjas
    .filter((franja) => franja?.inicio && franja?.fin)
    .map((franja) => ({
      value: `${franja.inicio}-${franja.fin}`,
      label: `${franja.inicio} – ${franja.fin}`,
    }));
}
