import { describe, expect, it } from "vitest";
import { contarFranjas, jornadaSchema, roomSchema } from "./scheduleConfigSchema";

/** Pruebas de las reglas de la jornada y las salas (HU-35): las mismas del back-end. */

const JORNADA = {
  hora_inicio_jornada: "08:00",
  inicio_almuerzo: "12:00",
  fin_almuerzo: "14:00",
  hora_fin_jornada: "18:00",
  duracion_presentacion_min: 60,
};

describe("contarFranjas", () => {
  it("cuenta las franjas igual que el back: los minutos sobrantes no forman franja", () => {
    expect(contarFranjas(JORNADA)).toBe(8);
    // 240 min / 45 = 5 por bloque (sobran 15).
    expect(contarFranjas({ ...JORNADA, duracion_presentacion_min: 45 })).toBe(10);
    expect(contarFranjas({ ...JORNADA, duracion_presentacion_min: 20 })).toBe(24);
  });
});

describe("jornadaSchema", () => {
  it("acepta una jornada en orden", () => {
    expect(jornadaSchema.safeParse(JORNADA).success).toBe(true);
  });

  it.each([
    ["inicio_almuerzo", { inicio_almuerzo: "07:00" }],
    ["fin_almuerzo", { fin_almuerzo: "11:00" }],
    ["hora_fin_jornada", { hora_fin_jornada: "13:00" }],
  ])("rechaza el orden incorrecto en %s", (campo, cambio) => {
    const resultado = jornadaSchema.safeParse({ ...JORNADA, ...cambio });
    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].path).toEqual([campo]);
  });

  it("exige una duración de 5 a 240 minutos y que quepa al menos una franja", () => {
    expect(jornadaSchema.safeParse({ ...JORNADA, duracion_presentacion_min: 4 }).success).toBe(false);
    expect(jornadaSchema.safeParse({ ...JORNADA, duracion_presentacion_min: 241 }).success).toBe(false);
    const sinFranjas = jornadaSchema.safeParse({ ...JORNADA, duracion_presentacion_min: 240,
      inicio_almuerzo: "09:00", fin_almuerzo: "17:00" });
    expect(sinFranjas.success).toBe(false);
    expect(sinFranjas.error.issues[0].path).toEqual(["duracion_presentacion_min"]);
  });
});

describe("roomSchema", () => {
  it("acepta un enlace http o https, o ninguno", () => {
    for (const enlace of ["", "https://meet.google.com/abc", "http://zoom.us/j/1"]) {
      expect(roomSchema.safeParse({ nombre: "Sala 1", capacidad: 30, enlace_virtual: enlace }).success).toBe(true);
    }
  });

  it("rechaza un enlace sin http(s) y una capacidad fuera de rango", () => {
    expect(roomSchema.safeParse({ nombre: "Sala 1", capacidad: 30, enlace_virtual: "Bloque A" }).success).toBe(false);
    expect(roomSchema.safeParse({ nombre: "Sala 1", capacidad: 0 }).success).toBe(false);
    expect(roomSchema.safeParse({ nombre: "Sala 1", capacidad: 10001 }).success).toBe(false);
  });
});
