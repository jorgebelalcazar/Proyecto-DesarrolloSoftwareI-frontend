import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AgendaPublicationActions from "./AgendaPublicationActions";
import { useAuth } from "../context/AuthContext";
import { getAgendaPublicationStatus, publishAgenda } from "../services/intelligentAgendaService";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../services/intelligentAgendaService", () => ({
  getAgendaPublicationStatus: vi.fn(),
  publishAgenda: vi.fn(),
}));

const sessions = [
  { sesion_id: 1, presentaciones: [{ articulo_id: 1 }, { articulo_id: 2 }] },
  { sesion_id: 2, presentaciones: [{ articulo_id: 3 }] },
];

function Harness({ draft = sessions }) {
  const [published, setPublished] = useState(null);
  return <AgendaPublicationActions sessions={draft} published={published} setPublished={setPublished} />;
}

beforeEach(() => {
  useAuth.mockReturnValue({ activeRole: "COMITE" });
  getAgendaPublicationStatus.mockResolvedValue(false);
  publishAgenda.mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("Publicación de agenda", () => {
  it("ofrece la acción al Comité y muestra el total real en el diálogo", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(await screen.findByRole("button", { name: "Publicar Agenda" }));
    const dialog = screen.getByRole("dialog", { name: "Confirmar publicación de agenda" });
    expect(within(dialog).getByText(/3 ponencias agendadas/)).toBeInTheDocument();
    expect(within(dialog).getByText(/visible oficialmente/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(publishAgenda).not.toHaveBeenCalled();
  });

  it.each(["ADMIN", "AUTOR", null])("no ofrece la acción al rol %s", async (activeRole) => {
    useAuth.mockReturnValue({ activeRole });
    render(<Harness />);
    await waitFor(() => expect(getAgendaPublicationStatus).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Publicar Agenda" })).not.toBeInTheDocument();
  });

  it("no permite publicar sin sesiones", async () => {
    render(<Harness draft={[]} />);
    expect(await screen.findByRole("button", { name: "Publicar Agenda" })).toBeDisabled();
    expect(screen.getByText(/No hay sesiones programadas/)).toBeInTheDocument();
  });

  it("envía una sola solicitud, muestra carga y confirma el estado oficial", async () => {
    let finish;
    publishAgenda.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    getAgendaPublicationStatus.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(await screen.findByRole("button", { name: "Publicar Agenda" }));
    const confirm = screen.getByRole("button", { name: "Confirmar publicación" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(screen.getByRole("button", { name: "Publicando..." })).toBeDisabled();
    expect(publishAgenda).toHaveBeenCalledTimes(1);
    finish();
    expect(await screen.findByText("Publicada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publicar Agenda" })).not.toBeInTheDocument();
  });

  it("muestra el estado publicado al abrir la pantalla", async () => {
    getAgendaPublicationStatus.mockResolvedValue(true);
    render(<Harness draft={null} />);
    expect(await screen.findByText("Publicada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publicar Agenda" })).not.toBeInTheDocument();
  });

  it.each([
    [400, { detail: "Hay artículos con aval sin horario asignado." }, /aval sin horario/],
    [401, {}, /Inicia sesión/],
    [403, {}, /Solo el Comité/],
    [500, {}, /servidor no pudo/],
  ])("conserva el estado ante HTTP %s", async (status, data, message) => {
    publishAgenda.mockRejectedValue({ response: { status, data } });
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(await screen.findByRole("button", { name: "Publicar Agenda" }));
    await user.click(screen.getByRole("button", { name: "Confirmar publicación" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText("Publicada")).not.toBeInTheDocument();
  });

  it("exige consultar el estado tras un fallo de conexión", async () => {
    publishAgenda.mockRejectedValue(new Error("Network Error"));
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(await screen.findByRole("button", { name: "Publicar Agenda" }));
    await user.click(screen.getByRole("button", { name: "Confirmar publicación" }));
    expect(await screen.findByText(/No se pudo conectar/)).toBeInTheDocument();
    expect(screen.queryByText("Publicada")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publicar Agenda" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Consultar estado" }));
    expect(await screen.findByRole("button", { name: "Publicar Agenda" })).toBeEnabled();
  });

  it("no repite una solicitud aceptada si el estado todavía no se confirma", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(await screen.findByRole("button", { name: "Publicar Agenda" }));
    await user.click(screen.getByRole("button", { name: "Confirmar publicación" }));
    expect(await screen.findByText(/estado aún no está confirmado/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publicar Agenda" })).not.toBeInTheDocument();
    expect(screen.queryByText("Publicada")).not.toBeInTheDocument();
  });
});
