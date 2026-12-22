import { describe, expect, it } from "vitest";
import { mensajesDelBack } from "./backendErrors";

describe("mensajesDelBack", () => {
  it("sin respuesta del servidor, avisa que no hubo conexión", () => {
    expect(mensajesDelBack(new Error("timeout"), "x").general).toMatch(/No fue posible conectar/);
  });

  it("usa detail como mensaje general", () => {
    const error = { response: { data: { detail: "No hay una edición vigente." } } };
    expect(mensajesDelBack(error, "x")).toEqual({ general: "No hay una edición vigente.", campos: {} });
  });

  it("devuelve el primer mensaje de cada campo", () => {
    const error = { response: { data: { nombre: ["Repetido.", "Otro"], capacidad: ["Muy grande."] } } };
    expect(mensajesDelBack(error, "x")).toEqual({
      general: "",
      campos: { nombre: "Repetido.", capacidad: "Muy grande." },
    });
  });

  it("sin datos útiles, usa el mensaje por defecto", () => {
    expect(mensajesDelBack({ response: { data: {} } }, "No se pudo guardar.").general).toBe("No se pudo guardar.");
  });
});
