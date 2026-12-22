import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyRecoveryPin } from "./recovery";

/** Pruebas de verifyRecoveryPin (POST /api/auth/verificar-pin/, HU-07). */

function respuestaFetch(status, data) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });
}

afterEach(() => vi.unstubAllGlobals());

describe("verifyRecoveryPin", () => {
  it("envía el correo y el PIN a verificar-pin y devuelve la respuesta", async () => {
    const fetchFalso = vi.fn(() => respuestaFetch(200, { detail: "El código es válido." }));
    vi.stubGlobal("fetch", fetchFalso);

    await expect(verifyRecoveryPin({ email: "ana@correo.com", pin: "123456" })).resolves.toEqual({
      detail: "El código es válido.",
    });
    const [url, opciones] = fetchFalso.mock.calls[0];
    expect(url).toMatch(/\/api\/auth\/verificar-pin\/$/);
    expect(opciones.method).toBe("POST");
    expect(JSON.parse(opciones.body)).toEqual({ correo: "ana@correo.com", pin: "123456" });
  });

  it("lanza el mensaje del back si el PIN no sirve o tiene mal formato", async () => {
    vi.stubGlobal("fetch", vi.fn(() => respuestaFetch(400, { detail: "El código no es válido." })));
    await expect(verifyRecoveryPin({ email: "a@b.co", pin: "000000" })).rejects.toThrow(
      "El código no es válido."
    );

    vi.stubGlobal("fetch", vi.fn(() => respuestaFetch(400, { pin: ["Debe tener 6 dígitos."] })));
    await expect(verifyRecoveryPin({ email: "a@b.co", pin: "1" })).rejects.toThrow(
      "Debe tener 6 dígitos."
    );
  });

  it("avisa si no hay conexión con el servidor", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(verifyRecoveryPin({ email: "a@b.co", pin: "123456" })).rejects.toThrow(
      /No pudimos conectar/
    );
  });
});
