/**
 * Pruebas de los componentes ajustados a la regla set-state-in-effect de
 * React 19 (HU-44, limpieza de lint).
 *
 * Los estados que antes se reiniciaban dentro de un useEffect ahora se
 * ajustan durante el render o en el evento. Estas pruebas comprueban que el
 * comportamiento visible sigue igual: cargar al abrir, recargar al cambiar
 * de dato y precargar los formularios.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import ArticleDetailModal from "./ArticleDetailModal";
import AssignEvaluatorsDialog from "./AssignEvaluatorsDialog";
import ConferenceRubricEditor from "./ConferenceRubricEditor";
import EditSessionModal from "./EditSessionModal";
import UsersDirectoryTable from "./UsersDirectoryTable";
import { getArticleDetail, getArticleVersions } from "../services/articleService";
import { getConferenceRubric } from "../services/rubricService";
import { getRooms } from "../services/scheduleConfigService";

vi.mock("../services/articleService", () => ({
  getArticleDetail: vi.fn(),
  getArticleVersions: vi.fn(),
}));
vi.mock("../services/rubricService", () => ({
  getConferenceRubric: vi.fn(),
  saveConferenceRubric: vi.fn(),
}));
vi.mock("../services/scheduleConfigService", () => ({ getRooms: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("ArticleDetailModal", () => {
  function renderModal(props) {
    return render(
      <MemoryRouter>
        <ArticleDetailModal onClose={() => {}} {...props} />
      </MemoryRouter>
    );
  }

  it("carga la ficha al abrir y vuelve a cargar al cambiar de artículo", async () => {
    getArticleDetail.mockImplementation(async (id) => ({ id, titulo: `Artículo ${id}` }));
    getArticleVersions.mockResolvedValue([]);

    const { rerender } = renderModal({ open: true, articleId: 5 });
    expect(await screen.findByText("Artículo 5")).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ArticleDetailModal open articleId={8} onClose={() => {}} />
      </MemoryRouter>
    );

    expect(await screen.findByText("Artículo 8")).toBeInTheDocument();
    expect(getArticleDetail).toHaveBeenCalledTimes(2);
    expect(getArticleDetail).toHaveBeenLastCalledWith(8);
  });

  it("cerrado no consulta nada", () => {
    renderModal({ open: false, articleId: 5 });

    expect(getArticleDetail).not.toHaveBeenCalled();
  });
});

describe("AssignEvaluatorsDialog", () => {
  it("precarga los jurados que ya tiene el artículo", async () => {
    const jurado = { id: 7, nombres: "Ana", apellidos: "Pérez", correo: "ana@correo.com" };
    const articulo = { id: 1, titulo: "Artículo", revisiones: [{ revisor_id: 7 }] };

    render(
      <AssignEvaluatorsDialog
        open
        onClose={() => {}}
        articulo={articulo}
        evaluadoresProp={[jurado]}
        onSuccess={() => {}}
      />
    );

    expect((await screen.findAllByText(/Ana Pérez/)).length).toBeGreaterThan(0);
  });
});

describe("ConferenceRubricEditor", () => {
  it("sin edición no consulta la rúbrica ni queda cargando", () => {
    render(<ConferenceRubricEditor conferenciaId={null} />);

    expect(getConferenceRubric).not.toHaveBeenCalled();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("con edición consulta su rúbrica", async () => {
    getConferenceRubric.mockResolvedValue({ criterios: [] });

    render(<ConferenceRubricEditor conferenciaId={3} />);

    await waitFor(() => expect(getConferenceRubric).toHaveBeenCalledWith(3));
  });
});

describe("EditSessionModal", () => {
  it("precarga el día de la ponencia y usa las salas recibidas", async () => {
    const presentation = { id: 1, dia: "Martes", sala_id: 2, bloque_horario: "" };

    render(
      <EditSessionModal
        open
        onClose={() => {}}
        presentation={presentation}
        rooms={[{ id: 2, nombre: "Sala Dos" }]}
        onSave={() => {}}
      />
    );

    expect(await screen.findByText("Martes")).toBeInTheDocument();
    expect(screen.getByText("Sala Dos")).toBeInTheDocument();
    expect(getRooms).not.toHaveBeenCalled();
  });
});

describe("EditSessionModal sin salas", () => {
  it("no inventa salas: consulta /api/salas/ y avisa si no hay", async () => {
    getRooms.mockResolvedValue([]);
    const user = userEvent.setup();

    render(
      <EditSessionModal
        open
        onClose={() => {}}
        presentation={{ id: 1, dia: "lunes", sala_id: "", bloque_horario: "" }}
        onSave={() => {}}
      />
    );

    await waitFor(() => expect(getRooms).toHaveBeenCalled());
    await user.click(screen.getByRole("combobox", { name: "Sala" }));

    expect(await screen.findByText(/No hay salas registradas/)).toBeInTheDocument();
    expect(screen.queryByText(/Auditorio Principal/)).not.toBeInTheDocument();
  });
});

describe("UsersDirectoryTable", () => {
  it("la caja de búsqueda sigue al filtro cuando cambia desde afuera", () => {
    const props = { users: [], onFiltersChange: () => {}, onRefresh: () => {} };
    const { rerender } = render(
      <UsersDirectoryTable {...props} filters={{ search: "ana", rol: "TODOS", activo: "TODOS" }} />
    );
    expect(screen.getByPlaceholderText("Buscar usuario")).toHaveValue("ana");

    rerender(
      <UsersDirectoryTable {...props} filters={{ search: "", rol: "TODOS", activo: "TODOS" }} />
    );

    expect(screen.getByPlaceholderText("Buscar usuario")).toHaveValue("");
  });
});
