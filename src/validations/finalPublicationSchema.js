import { z } from "zod";

export const MAX_FINAL_PDF_SIZE = 10 * 1024 * 1024;

const pdfFileSchema = z
  .custom((value) => typeof File !== "undefined" && value instanceof File, {
    message: "Selecciona un archivo PDF.",
  })
  .superRefine(async (file, context) => {
    if (!(typeof File !== "undefined" && file instanceof File)) return;

    if (file.size === 0) {
      context.addIssue({ code: "custom", message: "El archivo PDF está vacío." });
      return;
    }
    if (file.size > MAX_FINAL_PDF_SIZE) {
      context.addIssue({
        code: "custom",
        message: "El archivo no puede superar 10 MB.",
      });
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      context.addIssue({
        code: "custom",
        message: "El archivo debe tener extensión .pdf.",
      });
    }
    if (file.type && file.type.toLowerCase() !== "application/pdf") {
      context.addIssue({
        code: "custom",
        message: "El tipo del archivo debe ser PDF (application/pdf).",
      });
    }

    try {
      const signature = await file.slice(0, 5).text();
      if (signature !== "%PDF-") {
        context.addIssue({
          code: "custom",
          message: "El contenido del archivo no corresponde a un PDF válido.",
        });
      }
    } catch {
      context.addIssue({
        code: "custom",
        message: "No se pudo verificar el contenido del archivo PDF.",
      });
    }
  });

export const finalPublicationSchema = z.object({
  pdf_final: pdfFileSchema,
  pdf_copyright: pdfFileSchema,
});

