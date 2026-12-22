import { describe, expect, it } from "vitest";
import { coautoresDelArticulo, coautoresParaEnviar, errorDeCoautores } from "./coautores";
import { articleSchema, coautorSchema } from "../validations/articleSchema";

describe("coautores (HU-15)", () => {
  it("toma los coautores del back con sus tres datos", () => {
    expect(
      coautoresDelArticulo([
        { nombre_completo: "María López", correo: "Maria@U.CO", afiliacion: "Univalle", orden: 1 },
        "texto suelto",
      ])
    ).toEqual([{ nombre_completo: "María López", correo: "maria@u.co", afiliacion: "Univalle" }]);
  });

  it("envía los datos que escribió el autor, sin inventar correo ni afiliación", () => {
    expect(
      coautoresParaEnviar([
        { nombre_completo: " José Muñoz ", correo: " Jose@Uao.edu.co ", afiliacion: " UAO " },
      ])
    ).toEqual([{ nombre_completo: "José Muñoz", correo: "jose@uao.edu.co", afiliacion: "UAO" }]);
  });

  it("traduce el error por fila del back e indica el coautor", () => {
    expect(errorDeCoautores([{}, { correo: ["Este correo ya está en la lista."] }])).toBe(
      "Coautor 2: Este correo ya está en la lista."
    );
    expect(errorDeCoautores(["Máximo 10 coautores."])).toBe("Máximo 10 coautores.");
    expect(errorDeCoautores(undefined)).toBeNull();
  });
});

describe("coautorSchema", () => {
  it("acepta nombres con tildes y ñ", () => {
    const resultado = coautorSchema.safeParse({
      nombre_completo: "María José Muñoz",
      correo: "MARIA@correounivalle.edu.co",
      afiliacion: "Universidad del Valle",
    });
    expect(resultado.success).toBe(true);
    expect(resultado.data.correo).toBe("maria@correounivalle.edu.co");
  });

  it("exige correo válido y afiliación", () => {
    const resultado = coautorSchema.safeParse({ nombre_completo: "Ana Ruiz", correo: "ana", afiliacion: "" });
    const campos = resultado.error.issues.map((issue) => issue.path[0]);
    expect(campos).toEqual(expect.arrayContaining(["correo", "afiliacion"]));
  });

  it("el artículo no admite dos coautores con el mismo correo", () => {
    const coautor = { nombre_completo: "Ana Ruiz", correo: "ana@u.co", afiliacion: "Univalle" };
    const resultado = articleSchema.safeParse({
      titulo: "Un título suficientemente largo",
      linea_tematica: 1,
      resumen: "Resumen corto.",
      palabras_clave: ["prueba"],
      coautores: [coautor, coautor],
    });
    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].message).toBe("Hay coautores con el mismo correo.");
  });
});
