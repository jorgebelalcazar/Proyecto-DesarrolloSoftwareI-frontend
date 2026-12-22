import { describe, expect, it } from "vitest";
import { fechaDelDia, opcionesDeFranjas } from "./agendaFechas";

describe("fechaDelDia", () => {
  it("mueve la ponencia a otro día de la misma semana", () => {
    // 2027-05-18 es martes.
    expect(fechaDelDia("2027-05-18", "jueves")).toBe("2027-05-20");
    expect(fechaDelDia("2027-05-18", "lunes")).toBe("2027-05-17");
    expect(fechaDelDia("2027-05-18", "martes")).toBe("2027-05-18");
  });

  it("cruza el cambio de mes", () => {
    // 2027-06-01 es martes; el lunes de esa semana es 31 de mayo.
    expect(fechaDelDia("2027-06-01", "lunes")).toBe("2027-05-31");
  });

  it("sin datos válidos devuelve la fecha original", () => {
    expect(fechaDelDia("2027-05-18", "feriado")).toBe("2027-05-18");
    expect(fechaDelDia("", "lunes")).toBe("");
    expect(fechaDelDia(undefined, "lunes")).toBeUndefined();
  });
});

describe("opcionesDeFranjas", () => {
  it("convierte las franjas del back en opciones del selector", () => {
    expect(opcionesDeFranjas([{ inicio: "08:00", fin: "08:30" }, { inicio: "" }])).toEqual([
      { value: "08:00-08:30", label: "08:00 – 08:30" },
    ]);
    expect(opcionesDeFranjas(null)).toEqual([]);
  });
});
