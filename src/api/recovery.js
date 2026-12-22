// La misma variable que el resto del front: en Vercel solo se configura VITE_API_URL.
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export async function requestRecoveryPin(email, captchaToken) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/solicitar-pin/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email, captcha: captchaToken }),
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor. Comprueba que el backend esté iniciado.",
    );
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // Si el servidor devolvió una respuesta sin JSON, usamos un mensaje claro abajo.
  }

  if (!response.ok) {
    const detail =
      data.detail ||
      data.correo?.[0] ||
      data.captcha?.[0] ||
      "No fue posible enviar el código. Inténtalo de nuevo.";
    throw new Error(detail);
  }

  return data;
}

/**
 * Comprueba el PIN sin gastarlo (POST /api/auth/verificar-pin/, HU-07).
 *
 * Se usa en el paso 2 para no pedir la nueva clave con un PIN incorrecto.
 * Comparte con confirmar-pin los 3 intentos del código: un error aquí
 * cuenta allá. El PIN sigue disponible para confirmRecoveryPin.
 */
export async function verifyRecoveryPin({ email, pin }) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/verificar-pin/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: email, pin }),
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor. Comprueba que el backend esté iniciado.",
    );
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // Si el servidor devolvió una respuesta sin JSON, usamos un mensaje claro abajo.
  }

  if (!response.ok) {
    const detail =
      data.detail ||
      data.pin?.[0] ||
      data.correo?.[0] ||
      "El código ingresado no es válido o ha expirado.";
    throw new Error(detail);
  }

  return data;
}

export async function confirmRecoveryPin({
  email,
  pin,
  password,
  confirmPassword,
}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/confirmar-pin/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        correo: email,
        pin,
        clave: password,
        confirmacion_clave: confirmPassword,
      }),
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor. Comprueba que el backend esté iniciado.",
    );
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // Si el servidor devolvió una respuesta sin JSON, usamos un mensaje claro abajo.
  }

  if (!response.ok) {
    const detail =
      data.detail ||
      data.pin?.[0] ||
      data.clave?.[0] ||
      data.confirmacion_clave?.[0] ||
      data.correo?.[0] ||
      "No fue posible cambiar la contraseña. Revisa los datos e inténtalo de nuevo.";
    throw new Error(detail);
  }

  return data;
}