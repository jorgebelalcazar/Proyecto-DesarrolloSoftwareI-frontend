/**
 * Coautores en el formulario de postulación y edición (HU-14, HU-15, HU-20).
 * Cada coautor se registra con nombre, correo y afiliación reales.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import SubmitArticleForm from "./SubmitArticleForm";
import {
  getActiveCallConfig,
  getThematicLines,
  updateArticleMetadata,
} from "../services/articleService";

vi.mock("../services/articleService", () => ({
  createArticleProposal: vi.fn(),
  getActiveCallConfig: vi.fn(),
  getArticleById: vi.fn(),
  getThematicLines: vi.fn(),
  updateArticleMetadata: vi.fn(),
}));
vi.mock("../hooks/useModificationWindow", () => ({
  useModificationWindow: () => ({ isLocked: false, reason: "" }),
}));

const articulo = {
  id: 5,
  titulo: "Pruebas automatizadas en equipos ágiles",
  linea_tematica: { id: 1, nombre: "Sistemas Inteligentes" },
  resumen: "Resumen del artículo de prueba.",
  palabras_clave: "pruebas, calidad",
  estado: "POSTULADO",
  coautores: [
    { nombre_completo: "Esteban Molina", correo: "esteban@empresa.co", afiliacion: "Empresa X", orden: 1 },
  ],
};

function renderFormulario() {
  render(
    <MemoryRouter>
      <SubmitArticleForm initialArticle={articulo} callConfig={{ id: 1 }} />
    </MemoryRouter>
  );
}

async function escribirCoautor(user, { nombre, correo, afiliacion }) {
  if (nombre) await user.type(screen.getByLabelText("Nombre completo"), nombre);
  if (correo) await user.type(screen.getByLabelText("Correo"), correo);
  if (afiliacion) await user.type(screen.getByLabelText("Afiliación"), afiliacion);
  await user.click(screen.getByRole("button", { name: "Agregar coautor" }));
}

beforeEach(() => {
  getThematicLines.mockResolvedValue([{ id: 1, nombre: "Sistemas Inteligentes" }]);
  getActiveCallConfig.mockResolvedValue(null);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Coautores del artículo", () => {
  it("muestra los coautores guardados con su correo y afiliación", async () => {
    renderFormulario();

    expect(
      await screen.findByText("1. Esteban Molina · esteban@empresa.co · Empresa X")
    ).toBeInTheDocument();
  });

  it("agrega un coautor con tildes y envía sus datos reales al guardar", async () => {
    updateArticleMetadata.mockResolvedValue({ id: 5 });
    const user = userEvent.setup();
    renderFormulario();
    await screen.findByText(/Esteban Molina/);

    await escribirCoautor(user, {
      nombre: "María José Muñoz",
      correo: "Maria.Munoz@correounivalle.edu.co",
      afiliacion: "Universidad del Valle",
    });
    expect(
      screen.getByText("2. María José Muñoz · maria.munoz@correounivalle.edu.co · Universidad del Valle")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(updateArticleMetadata).toHaveBeenCalled());
    const [, payload] = updateArticleMetadata.mock.calls[0];
    expect(payload.coautores).toEqual([
      { nombre_completo: "Esteban Molina", correo: "esteban@empresa.co", afiliacion: "Empresa X" },
      {
        nombre_completo: "María José Muñoz",
        correo: "maria.munoz@correounivalle.edu.co",
        afiliacion: "Universidad del Valle",
      },
    ]);
  });

  it("no agrega un coautor con correo inválido ni repetido", async () => {
    const user = userEvent.setup();
    renderFormulario();
    await screen.findByText(/Esteban Molina/);

    await escribirCoautor(user, { nombre: "Ana Ruiz", correo: "ana", afiliacion: "Icesi" });
    expect(screen.getByText(/Escribe un correo válido/)).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Correo"));
    await user.type(screen.getByLabelText("Correo"), "ESTEBAN@empresa.co");
    await user.click(screen.getByRole("button", { name: "Agregar coautor" }));
    expect(screen.getByText("Ese correo ya está en la lista de coautores.")).toBeInTheDocument();
    expect(screen.queryByText(/Ana Ruiz/)).not.toBeInTheDocument();
  });
});
