import { describe, expect, it } from "vitest";
import { finalPublicationSchema, MAX_FINAL_PDF_SIZE } from "./finalPublicationSchema";

function file(name, content = "%PDF-1.7", type = "application/pdf") {
  const value = new File([content], name, { type });
  value.slice = () => ({ text: async () => content.slice(0, 5) });
  return value;
}

describe("finalPublicationSchema", () => {
  it("requiere ambos documentos", async () => {
    const result = await finalPublicationSchema.safeParseAsync({
      pdf_final: null,
      pdf_copyright: null,
    });
    expect(result.success).toBe(false);
    expect(result.error.issues.map((issue) => issue.path[0])).toEqual([
      "pdf_final",
      "pdf_copyright",
    ]);
  });

  it("acepta MIME no informado cuando la extensión y firma confirman PDF", async () => {
    const valid = file("sin-mime.pdf", "%PDF-1.7", "");
    await expect(finalPublicationSchema.shape.pdf_final.safeParseAsync(valid)).resolves.toMatchObject({ success: true });
  });

  it("rechaza MIME distinto y contenido que no tenga firma PDF", async () => {
    const wrongMime = await finalPublicationSchema.shape.pdf_final.safeParseAsync(
      file("documento.pdf", "%PDF-1.7", "application/octet-stream")
    );
    expect(wrongMime.success).toBe(false);
    expect(wrongMime.error.issues.some((issue) => issue.message.includes("tipo"))).toBe(true);

    const wrongSignature = await finalPublicationSchema.shape.pdf_final.safeParseAsync(
      file("documento.pdf", "texto plano")
    );
    expect(wrongSignature.success).toBe(false);
    expect(wrongSignature.error.issues.some((issue) => issue.message.includes("contenido"))).toBe(true);
  });

  it("aplica el límite de tamaño contratado de 10 MiB", async () => {
    const oversized = file("grande.pdf", new Uint8Array(MAX_FINAL_PDF_SIZE + 1));
    const result = await finalPublicationSchema.shape.pdf_final.safeParseAsync(oversized);
    expect(result.success).toBe(false);
    expect(result.error.issues.some((issue) => issue.message.includes("10 MB"))).toBe(true);
  });
});
