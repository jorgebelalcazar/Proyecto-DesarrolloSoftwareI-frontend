import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FinalPublicationDocumentsForm from "./FinalPublicationDocumentsForm";
import { uploadArticleFinalDocuments } from "../services/articleService";

vi.mock("../services/articleService", () => ({
  uploadArticleFinalDocuments: vi.fn(),
}));

const article = {
  id: 42,
  acciones: { puede_subir_version_final: true },
};

function pdf(name) {
  const file = new File(["%PDF-1.7 contenido"], name, { type: "application/pdf" });
  file.slice = () => ({ text: async () => "%PDF-" });
  return file;
}

async function selectBoth(user, files = [pdf("publicacion.pdf"), pdf("copyright.pdf")]) {
  await user.upload(screen.getByLabelText("PDF Final de Publicación"), files[0]);
  await user.upload(screen.getByLabelText("PDF Cesión de Copyright"), files[1]);
}

describe("FinalPublicationDocumentsForm", () => {
  beforeEach(() => uploadArticleFinalDocuments.mockResolvedValue({ numero: 3 }));
  afterEach(cleanup);

  it("renderiza ambos campos y bloquea el envío si falta un documento", async () => {
    const user = userEvent.setup();
    render(<FinalPublicationDocumentsForm article={article} />);
    const send = screen.getByRole("button", { name: "Enviar documentos" });
    expect(send).toBeDisabled();
    await user.upload(screen.getByLabelText("PDF Final de Publicación"), pdf("final.pdf"));
    expect(send).toBeDisabled();
  });

  it("acepta los dos PDF válidos y muestra los nombres y tamaños", async () => {
    const user = userEvent.setup();
    render(<FinalPublicationDocumentsForm article={article} />);
    await selectBoth(user);
    expect(await screen.findByText("publicacion.pdf")).toBeInTheDocument();
    expect(screen.getByText("copyright.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar documentos" })).toBeEnabled();
  });

  it("rechaza una extensión que no sea PDF y un archivo mayor de 10 MB", async () => {
    const user = userEvent.setup();
    render(<FinalPublicationDocumentsForm article={article} />);
    const invalid = new File(["contenido"], "final.docx", { type: "application/pdf" });
    await user.upload(screen.getByLabelText("PDF Final de Publicación"), invalid);
    expect(await screen.findByText("El archivo debe tener extensión .pdf.")).toBeInTheDocument();

    const tooLarge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "copyright.pdf", { type: "application/pdf" });
    tooLarge.slice = () => ({ text: async () => "%PDF-" });
    await user.upload(screen.getByLabelText("PDF Cesión de Copyright"), tooLarge);
    expect(await screen.findByText("El archivo no puede superar 10 MB.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar documentos" })).toBeDisabled();
  });

  it("envía ambos documentos y muestra la respuesta exitosa", async () => {
    const user = userEvent.setup();
    render(<FinalPublicationDocumentsForm article={article} />);
    await selectBoth(user);
    await user.click(screen.getByRole("button", { name: "Enviar documentos" }));
    expect(await screen.findByText(/v3/)).toBeInTheDocument();
    expect(uploadArticleFinalDocuments).toHaveBeenCalledOnce();
    const [, documents] = uploadArticleFinalDocuments.mock.calls[0];
    expect(documents.pdf_final.name).toBe("publicacion.pdf");
    expect(documents.pdf_copyright.name).toBe("copyright.pdf");
  });

  it("bloquea envíos duplicados mientras la solicitud está pendiente", async () => {
    const user = userEvent.setup();
    uploadArticleFinalDocuments.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve({ numero: 4 }), 300)));
    render(<FinalPublicationDocumentsForm article={article} />);
    await selectBoth(user);
    const send = screen.getByRole("button", { name: "Enviar documentos" });
    fireEvent.click(send);
    fireEvent.click(send);
    await waitFor(() => expect(send).toBeDisabled());
    expect(uploadArticleFinalDocuments).toHaveBeenCalledOnce();
    expect(await screen.findByText(/v4/)).toBeInTheDocument();
  });

  it("muestra errores del servidor y permite volver a intentar", async () => {
    const user = userEvent.setup();
    uploadArticleFinalDocuments.mockRejectedValueOnce({ response: { status: 503 } });
    render(<FinalPublicationDocumentsForm article={article} />);
    await selectBoth(user);
    await user.click(screen.getByRole("button", { name: "Enviar documentos" }));
    expect(await screen.findByText(/almacenamiento de documentos no está disponible/i)).toBeInTheDocument();
    uploadArticleFinalDocuments.mockResolvedValueOnce({ numero: 5 });
    await user.click(screen.getByRole("button", { name: "Enviar documentos" }));
    expect(await screen.findByText(/v5/)).toBeInTheDocument();
  });

  it("informa el motivo del backend cuando la acción está bloqueada", () => {
    render(<FinalPublicationDocumentsForm article={{ id: 42, acciones: {
      puede_subir_version_final: false,
      motivo_sin_version_final: "El plazo de versión final venció.",
    } }} />);
    expect(screen.getByText("El plazo de versión final venció.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar documentos" })).toBeDisabled();
  });
});
