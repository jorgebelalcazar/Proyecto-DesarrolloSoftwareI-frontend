/**
 * HU-21: el Comité deshabilita un artículo desde el catálogo (HU-18).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ArticlesCatalog from "./ArticlesCatalog";
import { useAuth } from "../context/AuthContext";
import { disableArticle } from "../services/articlesService";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../services/articlesService", () => ({
  disableArticle: vi.fn(),
  fetchCommitteeEvaluators: vi.fn().mockResolvedValue([]),
  assignArticleEvaluators: vi.fn(),
}));

const articulo = {
  id: 4,
  titulo: "Redes neuronales en Colombia",
  estado: "POSTULADO",
  autor_responsable: { nombres: "Ana", apellidos: "Pérez" },
  linea_tematica: { nombre: "Sistemas Inteligentes" },
};

async function buscar(user) {
  await user.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  return screen.findByText("Redes neuronales en Colombia");
}

function renderCatalogo() {
  const fetchArticles = vi.fn().mockResolvedValue([articulo]);
  render(
    <MemoryRouter>
      <ArticlesCatalog fetchArticles={fetchArticles} onViewVerdict={() => {}} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  useAuth.mockReturnValue({ activeRole: "COMITE" });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Deshabilitar artículo (HU-21)", () => {
  it("el Comité lo deshabilita con un motivo y la fila cambia de estado", async () => {
    disableArticle.mockResolvedValue({ id: 4, estado: "DESHABILITADO", aviso_enviado: true });
    const user = userEvent.setup();
    renderCatalogo();
    await buscar(user);

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    const dialogo = screen.getByRole("dialog", { name: "Deshabilitar artículo" });
    await user.type(within(dialogo).getByLabelText(/Motivo/), "Plagio comprobado por el comité.");
    await user.click(within(dialogo).getByRole("button", { name: "Confirmar deshabilitación" }));

    await waitFor(() =>
      expect(disableArticle).toHaveBeenCalledWith(4, "Plagio comprobado por el comité.")
    );
    expect(await screen.findByText(/Se avisó al autor por correo/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Deshabilitar" })).not.toBeInTheDocument();
  });

  it("muestra el error del back-end dentro del diálogo", async () => {
    disableArticle.mockRejectedValue({
      response: { data: { detail: "El artículo ya está deshabilitado." } },
    });
    const user = userEvent.setup();
    renderCatalogo();
    await buscar(user);

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    const dialogo = screen.getByRole("dialog", { name: "Deshabilitar artículo" });
    await user.type(within(dialogo).getByLabelText(/Motivo/), "Motivo suficientemente largo.");
    await user.click(within(dialogo).getByRole("button", { name: "Confirmar deshabilitación" }));

    expect(await within(dialogo).findByText("El artículo ya está deshabilitado.")).toBeInTheDocument();
  });

  it("el Administrador no ve el botón (el back-end solo lo permite al Comité)", async () => {
    useAuth.mockReturnValue({ activeRole: "ADMIN" });
    const user = userEvent.setup();
    renderCatalogo();
    await buscar(user);

    expect(screen.queryByRole("button", { name: "Deshabilitar" })).not.toBeInTheDocument();
  });
});
