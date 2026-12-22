import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminDashboard from "./AdminDashboard";
import ComiteDashboard from "./ComiteDashboard";
import AuthorDashboard from "./AuthorDashboard";
import { useAuth } from "../context/AuthContext.jsx";
import {
  fetchAdminDashboard,
  fetchComiteDashboard,
  fetchConferenceOptions,
} from "../services/dashboardService.js";
import { fetchAuthorDashboard } from "../services/authorDashboardService";

/**
 * Pruebas de la HU-44 en los dashboards:
 *   - 44.2a: cada gráfico de ApexCharts tiene el toolbar para descargar en
 *     PNG, SVG y CSV (apoya el CP-41a).
 *   - Filtro por edición: el selector envía ?conferencia=<id> al back.
 *
 * ApexCharts no dibuja en jsdom, así que se reemplaza por un componente que
 * guarda las opciones que recibe cada gráfico.
 */

const graficos = [];
vi.mock("react-apexcharts", () => ({
  default: (props) => {
    graficos.push(props);
    return <div data-testid="grafico" />;
  },
}));
vi.mock("../context/AuthContext.jsx", () => ({ useAuth: vi.fn() }));
vi.mock("../services/dashboardService.js", () => ({
  fetchAdminDashboard: vi.fn(),
  fetchComiteDashboard: vi.fn(),
  fetchConferenceOptions: vi.fn(),
}));
vi.mock("../services/authorDashboardService", () => ({ fetchAuthorDashboard: vi.fn() }));

const ESTADOS = [
  { estado: "POSTULADO", etiqueta: "Postulado", total: 2 },
  { estado: "CON_AVAL_PRESENTACION", etiqueta: "Con aval para presentación", total: 1 },
];

const ADMIN = {
  conferencia: null,
  kpis: { usuarios_totales: 6, usuarios_activos: 5, usuarios_inactivos: 1, conferencias: 2, articulos: 3 },
  usuarios_por_rol: [
    { rol: "ADMIN", etiqueta: "Administrador", total: 1, activos: 1 },
    { rol: "COMITE", etiqueta: "Comité", total: 2, activos: 2 },
    { rol: "AUTOR", etiqueta: "Autor", total: 4, activos: 3 },
  ],
  articulos_por_estado: ESTADOS,
  actividad_mensual: [{ mes: "2026-12", usuarios_registrados: 2, articulos_postulados: 3 }],
};

const COMITE = {
  conferencia: null,
  kpis: {
    articulos_totales: 3, en_revision: 1, aceptados: 1, rechazados: 0, tasa_aceptacion: 100,
    tasa_rechazo: 0, con_aval_agenda: 1, con_aval_publicacion: 0,
    revisiones_pendientes: 1, revisiones_completadas: 2,
  },
  articulos_por_linea: [{ id: 1, nombre: "Sistemas de Software", total: 3 }],
  articulos_por_estado: ESTADOS,
  tasas: { aceptados: 1, rechazados: 0, evaluados: 1, tasa_aceptacion: 100, tasa_rechazo: 0 },
  avales: {
    pendientes_aval_presentacion: 0, solo_aval_presentacion: 1, con_aval_publicacion: 0,
    con_aval_agenda: 1, no_seleccionados: 0,
  },
  avance_evaluaciones: {
    asignadas: 3, completadas: 2, pendientes: 1, porcentaje_completadas: 66.67, porcentaje_pendientes: 33.33,
    por_articulo: [0, 1, 2, 3].map((n) => ({
      evaluaciones_completadas: n, etiqueta: `${n} de 3 evaluaciones`, total: n === 2 ? 1 : 0,
    })),
  },
};

const AUTOR = {
  conferencia: null,
  kpis: { articulos_totales: 3, en_evaluacion: 2, con_aval_presentacion: 1, con_aval_publicacion: 0 },
  articulos_por_estado: ESTADOS,
  avales: { esperando_aval: 0, con_aval_presentacion: 1, con_aval_publicacion: 0, no_seleccionados: 0 },
  proxima_fecha_limite: null,
};

const EDICIONES = [
  { id: 3, nombre: "Nexo 2027" },
  { id: 2, nombre: "Nexo 2026" },
];

beforeEach(() => {
  graficos.length = 0;
  useAuth.mockReturnValue({ activeRole: "ADMIN" });
  fetchConferenceOptions.mockResolvedValue(EDICIONES);
  fetchAdminDashboard.mockResolvedValue(ADMIN);
  fetchComiteDashboard.mockResolvedValue(COMITE);
  fetchAuthorDashboard.mockResolvedValue(AUTOR);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function verificarToolbarDeExportacion(opcionesDelGrafico) {
  const toolbar = opcionesDelGrafico.chart.toolbar;
  expect(toolbar.show).toBe(true);
  expect(toolbar.tools.download).toBe(true);
  for (const formato of ["png", "svg", "csv"]) {
    expect(toolbar.export[formato].filename).toBeTruthy();
  }
}

async function elegirEdicion(user, nombre) {
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: nombre }));
}

describe.each([
  ["Administrador", AdminDashboard, fetchAdminDashboard, 3],
  ["Comité", ComiteDashboard, fetchComiteDashboard, 3],
  ["Autor", AuthorDashboard, fetchAuthorDashboard, 1],
])("Dashboard del %s", (_rol, Dashboard, fetchDashboard, cantidadGraficos) => {
  it("cada gráfico permite descargar en PNG, SVG y CSV (HU-44.2a)", async () => {
    render(<Dashboard />);

    await waitFor(() => expect(screen.getAllByTestId("grafico")).toHaveLength(cantidadGraficos));
    const ultimos = graficos.slice(-cantidadGraficos);
    ultimos.forEach((grafico) => verificarToolbarDeExportacion(grafico.options));
    // Cada gráfico descarga con su propio nombre de archivo.
    const nombres = ultimos.map((grafico) => grafico.options.chart.toolbar.export.csv.filename);
    expect(new Set(nombres).size).toBe(cantidadGraficos);
  });

  it("filtra por edición: envía el id elegido y vuelve a todas", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await waitFor(() => expect(fetchDashboard).toHaveBeenCalled());
    expect(fetchDashboard.mock.calls[0][0].conferenciaId ?? null).toBeNull();

    await elegirEdicion(user, "Nexo 2027");
    await waitFor(() =>
      expect(fetchDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ conferenciaId: 3 }))
    );

    await elegirEdicion(user, "Todas las ediciones");
    await waitFor(() =>
      expect(fetchDashboard).toHaveBeenLastCalledWith(expect.objectContaining({ conferenciaId: null }))
    );
  });
});

describe("Selector de edición", () => {
  it("si la lista de ediciones no carga, el dashboard sigue con todas las ediciones", async () => {
    fetchConferenceOptions.mockRejectedValue(new Error("sin red"));
    render(<AdminDashboard />);

    await waitFor(() => expect(screen.getAllByTestId("grafico").length).toBeGreaterThan(0));
    expect(screen.getByRole("combobox")).toHaveTextContent("Todas las ediciones");
  });
});
