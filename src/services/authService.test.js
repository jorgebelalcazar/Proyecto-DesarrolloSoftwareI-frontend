import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REQUEST_TIMEOUT_MS, apiClient } from "./authService";

/**
 * Pruebas de la sesión en el cliente HTTP (revisión final, HU-44).
 *
 * El "servidor" se simula con un adapter de axios: no hay red. La renovación
 * usa axios.post directamente, así que se simula con vi.spyOn.
 */

function respuesta(config, status, data = {}) {
  return { data, status, statusText: String(status), headers: {}, config };
}

function error401(config) {
  const error = new Error("Request failed with status code 401");
  error.config = config;
  error.response = respuesta(config, 401, { detail: "Token inválido o expirado." });
  return Promise.reject(error);
}

let adapterOriginal;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("access_token", "acceso-vencido");
  localStorage.setItem("refresh_token", "renovacion-1");
  adapterOriginal = apiClient.defaults.adapter;
});

afterEach(() => {
  apiClient.defaults.adapter = adapterOriginal;
  vi.restoreAllMocks();
});

describe("tiempo de espera", () => {
  it("espera al menos 60 s para cubrir el arranque en frío de Render", () => {
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThanOrEqual(60000);
    expect(apiClient.defaults.timeout).toBe(REQUEST_TIMEOUT_MS);
  });
});

describe("renovación de la sesión ante un 401", () => {
  it("renueva el token, guarda los dos nuevos y reintenta la petición", async () => {
    const renovar = vi.spyOn(axios, "post").mockResolvedValue({
      data: { access: "acceso-nuevo", refresh: "renovacion-2" },
    });
    apiClient.defaults.adapter = vi.fn((config) =>
      config.headers.Authorization === "Bearer acceso-nuevo"
        ? Promise.resolve(respuesta(config, 200, { ok: true }))
        : error401(config)
    );

    const { data } = await apiClient.get("/api/articulos/mis-articulos/");

    expect(data).toEqual({ ok: true });
    expect(renovar).toHaveBeenCalledOnce();
    expect(renovar.mock.calls[0][0]).toMatch(/\/api\/auth\/refresh\/$/);
    expect(renovar.mock.calls[0][1]).toEqual({ refresh: "renovacion-1" });
    expect(localStorage.getItem("access_token")).toBe("acceso-nuevo");
    expect(localStorage.getItem("refresh_token")).toBe("renovacion-2");
  });

  it("si varias peticiones reciben 401 a la vez, renueva una sola vez", async () => {
    let terminarRenovacion;
    const renovar = vi.spyOn(axios, "post").mockReturnValue(
      new Promise((resolve) => {
        terminarRenovacion = () => resolve({ data: { access: "acceso-nuevo", refresh: "renovacion-2" } });
      })
    );
    apiClient.defaults.adapter = vi.fn((config) =>
      config.headers.Authorization === "Bearer acceso-nuevo"
        ? Promise.resolve(respuesta(config, 200, { url: config.url }))
        : error401(config)
    );

    const peticiones = Promise.all([
      apiClient.get("/api/dashboard/autor/"),
      apiClient.get("/api/conferencias/vigente/"),
    ]);
    await vi.waitFor(() => expect(renovar).toHaveBeenCalled());
    terminarRenovacion();
    const [primera, segunda] = await peticiones;

    expect(renovar).toHaveBeenCalledOnce();
    expect(primera.data.url).toBe("/api/dashboard/autor/");
    expect(segunda.data.url).toBe("/api/conferencias/vigente/");
  });

  it("si la renovación falla, cierra la sesión y avisa a la aplicación", async () => {
    vi.spyOn(axios, "post").mockRejectedValue(new Error("Token de renovación inválido"));
    apiClient.defaults.adapter = vi.fn((config) => error401(config));
    const aviso = vi.fn();
    window.addEventListener("auth:unauthorized", aviso);

    await expect(apiClient.get("/api/usuarios/mi-perfil/")).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(aviso).toHaveBeenCalled();
    window.removeEventListener("auth:unauthorized", aviso);
  });

  it("no reintenta más de una vez la misma petición", async () => {
    vi.spyOn(axios, "post").mockResolvedValue({
      data: { access: "acceso-nuevo", refresh: "renovacion-2" },
    });
    apiClient.defaults.adapter = vi.fn((config) => error401(config));

    await expect(apiClient.get("/api/agenda/")).rejects.toMatchObject({ response: { status: 401 } });

    // Original + un único reintento.
    expect(apiClient.defaults.adapter).toHaveBeenCalledTimes(2);
  });

  it("un 401 del login no intenta renovar ni cierra la sesión", async () => {
    const renovar = vi.spyOn(axios, "post");
    apiClient.defaults.adapter = vi.fn((config) => error401(config));

    await expect(
      apiClient.post("/api/auth/login/", { correo: "a@b.co", clave: "x" })
    ).rejects.toMatchObject({ response: { status: 401 } });

    expect(renovar).not.toHaveBeenCalled();
    expect(localStorage.getItem("refresh_token")).toBe("renovacion-1");
  });

  it("sin token de renovación, cierra la sesión sin intentar renovar", async () => {
    localStorage.removeItem("refresh_token");
    const renovar = vi.spyOn(axios, "post");
    apiClient.defaults.adapter = vi.fn((config) => error401(config));

    await expect(apiClient.get("/api/agenda/")).rejects.toBeTruthy();

    expect(renovar).not.toHaveBeenCalled();
    expect(localStorage.getItem("access_token")).toBeNull();
  });
});
