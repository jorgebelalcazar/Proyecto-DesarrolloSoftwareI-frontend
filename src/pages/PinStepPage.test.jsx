import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PinStepPage from "./PinStepPage";
import { confirmRecoveryPin, verifyRecoveryPin } from "../api/recovery.js";

/**
 * Pruebas del paso 2 de la recuperación de clave (HU-07, verificar-pin).
 * El PIN se comprueba en el back antes de pedir la nueva clave.
 */

vi.mock("../api/recovery.js", () => ({
  confirmRecoveryPin: vi.fn(),
  verifyRecoveryPin: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function escribirPin(user, pin = "123456") {
  render(<PinStepPage email="ana@correo.com" navigate={vi.fn()} />);
  await user.type(screen.getByPlaceholderText("000000"), pin);
  await user.click(screen.getByRole("button", { name: "Continuar" }));
}

describe("Paso 2: verificar el PIN", () => {
  it("con un PIN válido pasa al paso 3 sin cambiar todavía la clave", async () => {
    const user = userEvent.setup();
    verifyRecoveryPin.mockResolvedValue({ detail: "El código es válido." });

    await escribirPin(user);

    expect(await screen.findByText("Crea tu nueva contraseña")).toBeInTheDocument();
    expect(verifyRecoveryPin).toHaveBeenCalledWith({ email: "ana@correo.com", pin: "123456" });
    expect(confirmRecoveryPin).not.toHaveBeenCalled();
  });

  it("con un PIN incorrecto muestra el error del back y se queda en el paso 2", async () => {
    const user = userEvent.setup();
    verifyRecoveryPin.mockRejectedValue(
      new Error("El código no es válido o ya venció. Solicite uno nuevo.")
    );

    await escribirPin(user, "000000");

    expect(await screen.findByText(/El código no es válido o ya venció/)).toBeInTheDocument();
    expect(screen.queryByText("Crea tu nueva contraseña")).not.toBeInTheDocument();
    expect(screen.getByText("Revisa tu correo")).toBeInTheDocument();
  });

  it("no consulta el back si el PIN no tiene 6 dígitos", async () => {
    const user = userEvent.setup();
    render(<PinStepPage email="ana@correo.com" navigate={vi.fn()} />);

    await user.type(screen.getByPlaceholderText("000000"), "123");

    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
    expect(verifyRecoveryPin).not.toHaveBeenCalled();
  });
});
