import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./authService";
import { uploadArticleFinalDocuments } from "./articleService";

describe("uploadArticleFinalDocuments", () => {
  afterEach(() => vi.restoreAllMocks());

  it("construye FormData con los nombres exactos y reenvía el progreso Axios", async () => {
    const finalPdf = new File(["%PDF-"], "final.pdf", { type: "application/pdf" });
    const copyrightPdf = new File(["%PDF-"], "copyright.pdf", { type: "application/pdf" });
    let requestConfig;
    vi.spyOn(apiClient, "post").mockImplementation(async (path, body, config) => {
      expect(path).toBe("/api/articulos/7/version-final/");
      expect(body).toBeInstanceOf(FormData);
      expect(body.get("pdf_final")).toBe(finalPdf);
      expect(body.get("pdf_copyright")).toBe(copyrightPdf);
      requestConfig = config;
      return { data: { numero: 2 } };
    });
    const onProgress = vi.fn();
    await expect(uploadArticleFinalDocuments(7, {
      pdf_final: finalPdf,
      pdf_copyright: copyrightPdf,
    }, onProgress)).resolves.toEqual({ numero: 2 });
    expect(requestConfig.headers["Content-Type"]).toBe("multipart/form-data");
    requestConfig.onUploadProgress({ loaded: 64, total: 100 });
    expect(onProgress).toHaveBeenCalledWith(64);
  });
});
