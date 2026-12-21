import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./authService";
import { getAgendaPublicationStatus, publishAgenda } from "./intelligentAgendaService";

vi.mock("./authService", () => ({ apiClient: { get: vi.fn(), patch: vi.fn() } }));

beforeEach(() => vi.resetAllMocks());

describe("servicio de publicación de agenda", () => {
  it("solicita la publicación sin cuerpo y con el rol Comité", async () => {
    apiClient.patch.mockResolvedValue({ data: {} });
    await publishAgenda();
    expect(apiClient.patch).toHaveBeenCalledOnce();
    expect(apiClient.patch).toHaveBeenCalledWith("/api/agenda/publicar/", undefined, {
      headers: { "X-Rol-Activo": "COMITE" },
    });
  });

  it("consulta el estado persistido de la conferencia vigente", async () => {
    apiClient.get.mockResolvedValue({ data: { agenda_publicada: true } });
    await expect(getAgendaPublicationStatus()).resolves.toBe(true);
    expect(apiClient.get).toHaveBeenCalledWith("/api/conferencias/vigente/");
  });

  it("rechaza una respuesta sin estado de publicación", async () => {
    apiClient.get.mockResolvedValue({ data: {} });
    await expect(getAgendaPublicationStatus()).rejects.toThrow(/estado de publicación/);
  });
});