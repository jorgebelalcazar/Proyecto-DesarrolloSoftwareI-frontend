import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RoomsAndScheduleAdmin from "./RoomsAndScheduleAdmin";
import {
  createRoom,
  getCurrentConference,
  getRooms,
  saveConferenceSchedule,
} from "../services/scheduleConfigService";

/**
 * Pruebas de "Salas y franjas" (HU-35, revisión final).
 *
 * Cubren los errores que tenía la pantalla: salas inventadas al cargar, una
 * sala falsa cuando el back rechazaba la creación, un botón de eliminar que
 * el back no permite y una jornada que se guardaba en un endpoint inexistente.
 */

vi.mock("./IntelligentAgendaPanel", () => ({ default: () => null }));
vi.mock("../services/scheduleConfigService", () => ({
  createRoom: vi.fn(),
  getCurrentConference: vi.fn(),
  getRooms: vi.fn(),
  saveConferenceSchedule: vi.fn(),
}));

const CONFERENCIA = {
  id: 3,
  nombre: "Nexo 2027",
  hora_inicio_jornada: "08:00:00",
  inicio_almuerzo: "12:00:00",
  fin_almuerzo: "14:00:00",
  hora_fin_jornada: "18:00:00",
  duracion_presentacion_min: 60,
  agenda_publicada: false,
  dias_agenda: ["2027-03-01", "2027-03-02"],
  franjas: [],
};

const SALA = { id: 7, conferencia: 3, nombre: "Auditorio 1", capacidad: 80, enlace_virtual: "" };

function error400(data) {
  return Object.assign(new Error("400"), { response: { status: 400, data } });
}

beforeEach(() => {
  getRooms.mockResolvedValue([SALA]);
  getCurrentConference.mockResolvedValue(CONFERENCIA);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("Salas", () => {
  it("muestra solo las salas del back, sin salas inventadas ni botón de eliminar", async () => {
    render(<RoomsAndScheduleAdmin />);

    expect(await screen.findByText("Auditorio 1")).toBeInTheDocument();
    expect(screen.queryByText("Auditorio Principal")).not.toBeInTheDocument();
    expect(screen.queryByText("Sala B - Ingeniería")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Eliminar/ })).not.toBeInTheDocument();
  });

  it("si el back rechaza la sala, muestra su error y no la agrega", async () => {
    const user = userEvent.setup();
    createRoom.mockRejectedValue(
      error400({ nombre: ["Ya existe una sala con ese nombre en esta edición."] })
    );
    render(<RoomsAndScheduleAdmin />);
    await screen.findByText("Auditorio 1");

    await user.type(screen.getByLabelText("Nombre de la sala"), "Sala Norte");
    await user.click(screen.getByRole("button", { name: "Agregar sala" }));

    expect(
      await screen.findByText("Ya existe una sala con ese nombre en esta edición.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Sala Norte")).not.toBeInTheDocument();
    expect(screen.queryByText(/agregada correctamente/)).not.toBeInTheDocument();
  });

  it("agrega la sala con los datos que devuelve el back y envía el enlace virtual", async () => {
    const user = userEvent.setup();
    createRoom.mockResolvedValue({
      id: 8,
      conferencia: 3,
      nombre: "Sala Virtual",
      capacidad: 40,
      enlace_virtual: "https://meet.google.com/abc",
    });
    render(<RoomsAndScheduleAdmin />);
    await screen.findByText("Auditorio 1");

    await user.type(screen.getByLabelText("Nombre de la sala"), "Sala Virtual");
    // paste en vez de type: pega el enlace de una vez (escribir letra por letra es lento).
    await user.click(screen.getByLabelText("Enlace virtual (opcional)"));
    await user.paste("https://meet.google.com/abc");
    await user.click(screen.getByRole("button", { name: "Agregar sala" }));

    expect(await screen.findByText("Sala Virtual")).toBeInTheDocument();
    expect(createRoom).toHaveBeenCalledWith({
      nombre: "Sala Virtual",
      capacidad: 40,
      enlace_virtual: "https://meet.google.com/abc",
    });
  });

  it("si el back no devuelve la sala creada, avisa y no rompe la tabla", async () => {
    const user = userEvent.setup();
    createRoom.mockResolvedValue(undefined);
    render(<RoomsAndScheduleAdmin />);
    await screen.findByText("Auditorio 1");

    await user.type(screen.getByLabelText("Nombre de la sala"), "Sala Este");
    await user.click(screen.getByRole("button", { name: "Agregar sala" }));

    expect(await screen.findByText(/no confirmó la sala/)).toBeInTheDocument();
    expect(screen.getByText("Auditorio 1")).toBeInTheDocument();
  });

  it("valida el enlace antes de enviarlo", async () => {
    const user = userEvent.setup();
    render(<RoomsAndScheduleAdmin />);
    await screen.findByText("Auditorio 1");

    await user.type(screen.getByLabelText("Nombre de la sala"), "Sala Sur");
    await user.type(screen.getByLabelText("Enlace virtual (opcional)"), "Bloque A");
    await user.click(screen.getByRole("button", { name: "Agregar sala" }));

    expect(await screen.findByText(/empiece por http/)).toBeInTheDocument();
    expect(createRoom).not.toHaveBeenCalled();
  });
});

describe("Jornada de la edición vigente", () => {
  it("muestra la jornada del back y calcula las franjas y la capacidad", async () => {
    render(<RoomsAndScheduleAdmin />);

    // 08-12 y 14-18 con presentaciones de 60 min: 8 franjas; 2 días y 1 sala.
    expect(
      await screen.findByText("8 franjas por día · capacidad: 16 presentaciones")
    ).toBeInTheDocument();
    expect(screen.getByText(/Nexo 2027 · aplica a 2 día/)).toBeInTheDocument();
  });

  it("guarda la jornada en la conferencia vigente (PATCH) y no en un endpoint aparte", async () => {
    const user = userEvent.setup();
    saveConferenceSchedule.mockResolvedValue({ ...CONFERENCIA, franjas: new Array(8).fill({}) });
    render(<RoomsAndScheduleAdmin />);

    await user.click(await screen.findByRole("button", { name: "Guardar jornada" }));

    await waitFor(() =>
      expect(saveConferenceSchedule).toHaveBeenCalledWith(3, {
        hora_inicio_jornada: "08:00",
        inicio_almuerzo: "12:00",
        fin_almuerzo: "14:00",
        hora_fin_jornada: "18:00",
        duracion_presentacion_min: 60,
      })
    );
    expect(await screen.findByText(/Jornada guardada: 8 franjas por día/)).toBeInTheDocument();
  });

  it("muestra el error del back si no guarda la jornada", async () => {
    const user = userEvent.setup();
    saveConferenceSchedule.mockRejectedValue(
      error400({ inicio_almuerzo: ["El almuerzo debe empezar después del inicio de la jornada."] })
    );
    render(<RoomsAndScheduleAdmin />);

    await user.click(await screen.findByRole("button", { name: "Guardar jornada" }));

    expect(
      (await screen.findAllByText("El almuerzo debe empezar después del inicio de la jornada.")).length
    ).toBeGreaterThan(0);
  });

  it("con la agenda publicada, la jornada no se puede modificar", async () => {
    getCurrentConference.mockResolvedValue({ ...CONFERENCIA, agenda_publicada: true });
    render(<RoomsAndScheduleAdmin />);

    expect(await screen.findByText(/la jornada no se puede modificar/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar jornada" })).toBeDisabled();
  });

  it("sin edición vigente, avisa y no deja agregar salas", async () => {
    getRooms.mockResolvedValue([]);
    getCurrentConference.mockResolvedValue(null);
    render(<RoomsAndScheduleAdmin />);

    expect(await screen.findByText(/No hay una edición vigente/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar sala" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Guardar jornada" })).not.toBeInTheDocument();
  });
});
