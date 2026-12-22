import { useState } from "react";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import LockResetRoundedIcon from "@mui/icons-material/LockResetRounded";
import CheckIcon from "@mui/icons-material/Check";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { confirmRecoveryPin, verifyRecoveryPin } from "../api/recovery.js";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

export default function PinStepPage({ email, navigate }) {
  const [step, setStep] = useState("pin"); // "pin" | "password"
  const [pin, setPin] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState("");

  const isLoading = status === "loading";
  const isPinComplete = pin.length === 6;
  const canSubmitPassword = password.length > 0 && confirmPassword.length > 0;
  const isPasswordStep = step === "password";

  function clearError() {
    if (status === "error") {
      setStatus("idle");
      setError("");
    }
  }

  function handlePinChange(event) {
    const clean = event.target.value.replace(/\D/g, "").slice(0, 6);
    setPin(clean);
    clearError();
  }

  /**
   * Paso 2 -> 3: comprueba el PIN en el back (verificar-pin) antes de pedir
   * la nueva clave. Así un PIN incorrecto o vencido se detecta aquí, y no
   * después de escribir la clave. El PIN no se gasta: confirmar-pin lo usa.
   */
  async function handleContinueToPassword(event) {
    event.preventDefault();
    if (!isPinComplete) {
      setError("Ingresa el código de verificación de 6 dígitos.");
      setStatus("error");
      return;
    }

    const recoveryEmail =
      email || window.sessionStorage.getItem("hu06-recovery-email") || "";
    if (!recoveryEmail) {
      setError("No se encontró el correo asociado. Vuelve a solicitar el código.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("loading");
    try {
      await verifyRecoveryPin({ email: recoveryEmail, pin });
      setStatus("idle");
      setStep("password");
    } catch (requestError) {
      setError(requestError?.message || "El código ingresado no es válido o ha expirado.");
      setStatus("error");
    }
  }

  async function handleSubmitPassword(event) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setError("Las claves no coinciden.");
      setStatus("error");
      return;
    }

    const recoveryEmail =
      email || window.sessionStorage.getItem("hu06-recovery-email") || "";

    if (!recoveryEmail) {
      setError("No se encontró el correo asociado. Vuelve a solicitar el código.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("loading");

    try {
      await confirmRecoveryPin({
        email: recoveryEmail,
        pin,
        password,
        confirmPassword,
      });

      window.sessionStorage.removeItem("hu06-recovery-email");
      setStatus("success");
      window.setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (requestError) {
      const msg =
        requestError?.message ||
        "El código ingresado no es válido o ha expirado.";
      setError(msg);
      setStatus("error");

      // Si el backend rechazó el código/PIN, regresamos a la pantalla del PIN
      if (/c[oó]digo|pin|venci[oó]|expir/i.test(msg)) {
        setStep("pin");
      }
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        bgcolor: "#f4f7fb",
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Barra superior pública */}
      <Box
        component="header"
        sx={{
          width: "100%",
          bgcolor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          px: { xs: 2.5, md: 5 },
          py: 1.5,
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "center",
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: "#245CD6",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 6px rgba(36, 92, 214, 0.25)",
            }}
          >
            <LayersRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.15,
                fontSize: "0.95rem",
              }}
            >
              Nexo
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontFamily: FONT_FAMILY,
                color: "#64748b",
                fontWeight: 600,
                letterSpacing: "0.06em",
                fontSize: "0.62rem",
                display: "block",
                mt: 0.15,
              }}
            >
              CONGRESOS ACADÉMICOS
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Contenedor central */}
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 2,
          py: 2.5,
        }}
      >
        <Card
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 510,
            border: "1px solid #e2e8f0",
            borderRadius: 4,
            bgcolor: "#ffffff",
            boxShadow: "0 4px 24px rgba(15, 23, 42, 0.04)",
          }}
        >
          <CardContent
            sx={{
              p: { xs: 3.5, sm: 5 },
              "&:last-child": { pb: { xs: 3.5, sm: 4.5 } },
            }}
          >
            <Stack spacing={3}>
              {/* Indicador de 3 pasos */}
              <Box
                aria-label={isPasswordStep ? "Paso 3 de 3" : "Paso 2 de 3"}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: { xs: 1, sm: 1.5 },
                }}
              >
                {/* Paso 1: siempre completado */}
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#dcfce7",
                      color: "#15803d",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckIcon sx={{ fontSize: 15 }} />
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 600,
                      color: "#15803d",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    SOLICITAR
                  </Typography>
                </Stack>

                <Box sx={{ flexGrow: 1, height: "2px", bgcolor: "#245CD6" }} />

                {/* Paso 2: activo o completado */}
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: isPasswordStep ? "#dcfce7" : "#245CD6",
                      color: isPasswordStep ? "#15803d" : "#ffffff",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {isPasswordStep ? <CheckIcon sx={{ fontSize: 15 }} /> : "2"}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: isPasswordStep ? 600 : 700,
                      color: isPasswordStep ? "#15803d" : "#245CD6",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    VERIFICAR
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    flexGrow: 1,
                    height: isPasswordStep ? "2px" : "1px",
                    bgcolor: isPasswordStep ? "#245CD6" : "#e2e8f0",
                  }}
                />

                {/* Paso 3: pendiente o activo */}
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: isPasswordStep ? "#245CD6" : "#f1f5f9",
                      color: isPasswordStep ? "#ffffff" : "#64748b",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    3
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: isPasswordStep ? 700 : 600,
                      color: isPasswordStep ? "#245CD6" : "#94a3b8",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    NUEVA CLAVE
                  </Typography>
                </Stack>
              </Box>

              {/* Encabezado dinámico */}
              <Box>
                <Box
                  component="span"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.6,
                    px: 1.5,
                    py: 0.4,
                    borderRadius: 1.5,
                    bgcolor: "#eff6ff",
                    color: "#245CD6",
                    fontFamily: FONT_FAMILY,
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    mb: 1.5,
                  }}
                >
                  {isPasswordStep ? (
                    <LockResetRoundedIcon sx={{ fontSize: 15 }} />
                  ) : (
                    <MarkEmailReadOutlinedIcon sx={{ fontSize: 14 }} />
                  )}
                  {isPasswordStep ? "Paso 3 de 3" : "Paso 2 de 3"}
                </Box>

                <Typography
                  variant="h4"
                  component="h1"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    fontWeight: 800,
                    color: "#0f172a",
                    fontSize: "1.75rem",
                    letterSpacing: "-0.02em",
                  }}
                >
                  {isPasswordStep ? "Crea tu nueva contraseña" : "Revisa tu correo"}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: FONT_FAMILY,
                    color: "#64748b",
                    mt: 0.85,
                    lineHeight: 1.55,
                  }}
                >
                  {isPasswordStep ? (
                    <>
                      Ingresa y confirma la nueva contraseña para tu cuenta{" "}
                      <Box component="strong" sx={{ color: "#0f172a", fontWeight: 700 }}>
                        {email}
                      </Box>
                      .
                    </>
                  ) : (
                    <>
                      Si encontramos una cuenta asociada a{" "}
                      <Box component="strong" sx={{ color: "#0f172a", fontWeight: 700 }}>
                        {email}
                      </Box>
                      , recibirás un código de seis dígitos. Escríbelo aquí para continuar.
                    </>
                  )}
                </Typography>
              </Box>

              {/* Paso 2A: Solo PIN */}
              {!isPasswordStep ? (
                <Box component="form" onSubmit={handleContinueToPassword} noValidate>
                  <Stack spacing={2.5}>
                    <Box>
                      <Typography
                        variant="caption"
                        component="label"
                        htmlFor="recovery-pin"
                        sx={{
                          display: "block",
                          fontFamily: FONT_FAMILY,
                          fontWeight: 600,
                          color: "#1e293b",
                          mb: 0.85,
                          fontSize: "0.8rem",
                        }}
                      >
                        Código de verificación <Box component="span">*</Box>
                      </Typography>
                      <TextField
                        id="recovery-pin"
                        name="pin"
                        fullWidth
                        size="small"
                        placeholder="000000"
                        value={pin}
                        onChange={handlePinChange}
                        inputProps={{
                          inputMode: "numeric",
                          autoComplete: "one-time-code",
                          pattern: "[0-9]{6}",
                          maxLength: 6,
                          style: {
                            fontFamily: FONT_FAMILY,
                            textAlign: "center",
                            letterSpacing: "0.45em",
                            fontWeight: 700,
                            fontSize: "1.2rem",
                          },
                        }}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            fontFamily: FONT_FAMILY,
                            borderRadius: 2,
                            bgcolor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#245CD6" },
                          },
                          "& input": { py: 1.3 },
                        }}
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: FONT_FAMILY,
                          color: "#64748b",
                          display: "block",
                          mt: 0.75,
                        }}
                      >
                        El código vence en 15 minutos.
                      </Typography>
                    </Box>

                    {status === "error" && error && (
                      <Alert
                        severity="error"
                        sx={{ fontFamily: FONT_FAMILY, borderRadius: 2, py: 0.75 }}
                      >
                        {error}
                      </Alert>
                    )}

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={!isPinComplete || isLoading}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "0.95rem",
                        letterSpacing: "-0.01em",
                        borderRadius: 2,
                        py: 1.35,
                        bgcolor: "#245CD6",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: "#1d4ed8",
                          boxShadow: "none",
                        },
                        "&.Mui-disabled": {
                          bgcolor: "#e2e8f0",
                          color: "#64748b",
                        },
                      }}
                    >
                      {isLoading ? "Verificando..." : "Continuar"}
                    </Button>
                  </Stack>
                </Box>
              ) : (
                /* Paso 2B: Solo Nueva Contraseña */
                <Box
                  component="form"
                  onSubmit={handleSubmitPassword}
                  noValidate
                  aria-busy={isLoading}
                >
                  <Stack spacing={2.25}>
                    <Box>
                      <Typography
                        variant="caption"
                        component="label"
                        htmlFor="recovery-password"
                        sx={{
                          display: "block",
                          fontFamily: FONT_FAMILY,
                          fontWeight: 600,
                          color: "#1e293b",
                          mb: 0.85,
                          fontSize: "0.8rem",
                        }}
                      >
                        Nueva contraseña <Box component="span">*</Box>
                      </Typography>
                      <TextField
                        id="recovery-password"
                        name="clave"
                        type="password"
                        required
                        fullWidth
                        size="small"
                        placeholder="Escribe tu nueva contraseña"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          clearError();
                        }}
                        disabled={isLoading || status === "success"}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            fontFamily: FONT_FAMILY,
                            borderRadius: 2,
                            bgcolor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#245CD6" },
                          },
                        }}
                      />
                    </Box>

                    <Box>
                      <Typography
                        variant="caption"
                        component="label"
                        htmlFor="recovery-confirm-password"
                        sx={{
                          display: "block",
                          fontFamily: FONT_FAMILY,
                          fontWeight: 600,
                          color: "#1e293b",
                          mb: 0.85,
                          fontSize: "0.8rem",
                        }}
                      >
                        Confirmar nueva contraseña <Box component="span">*</Box>
                      </Typography>
                      <TextField
                        id="recovery-confirm-password"
                        name="confirmacion_clave"
                        type="password"
                        required
                        fullWidth
                        size="small"
                        placeholder="Repite tu nueva contraseña"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          clearError();
                        }}
                        disabled={isLoading || status === "success"}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            fontFamily: FONT_FAMILY,
                            borderRadius: 2,
                            bgcolor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#245CD6" },
                          },
                        }}
                      />
                    </Box>

                    {status === "error" && error && (
                      <Alert
                        severity="error"
                        sx={{ fontFamily: FONT_FAMILY, borderRadius: 2, py: 0.75 }}
                      >
                        {error}
                      </Alert>
                    )}

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={!canSubmitPassword || isLoading || status === "success"}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "0.95rem",
                        letterSpacing: "-0.01em",
                        borderRadius: 2,
                        py: 1.35,
                        bgcolor: "#245CD6",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: "#1d4ed8",
                          boxShadow: "none",
                        },
                        "&.Mui-disabled": {
                          bgcolor: "#e2e8f0",
                          color: "#64748b",
                        },
                      }}
                    >
                      {isLoading
                        ? "Guardando contraseña…"
                        : status === "success"
                        ? "Contraseña actualizada…"
                        : "Cambiar contraseña"}
                    </Button>
                  </Stack>
                </Box>
              )}

              {/* Enlaces inferiores */}
              <Box sx={{ width: "100%", pt: 0.5 }}>
                <Divider sx={{ width: "100%", borderColor: "#f1f5f9", mb: 2 }} />
                <Box
                  sx={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 3.5,
                    flexWrap: "wrap",
                  }}
                >
                  {isPasswordStep ? (
                    <Button
                      type="button"
                      variant="text"
                      onClick={() => {
                        clearError();
                        setStep("pin");
                      }}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        color: "#475569",
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        letterSpacing: "-0.01em",
                        p: 0,
                        minWidth: "auto",
                        "&:hover": {
                          bgcolor: "transparent",
                          textDecoration: "underline",
                        },
                      }}
                    >
                      Cambiar código
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="text"
                      onClick={() => navigate("/recuperacion")}
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        color: "#475569",
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        letterSpacing: "-0.01em",
                        p: 0,
                        minWidth: "auto",
                        "&:hover": {
                          bgcolor: "transparent",
                          textDecoration: "underline",
                        },
                      }}
                    >
                      Cambiar correo
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="text"
                    onClick={() => navigate("/login")}
                    sx={{
                      fontFamily: FONT_FAMILY,
                      textTransform: "none",
                      color: "#245CD6",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      letterSpacing: "-0.01em",
                      p: 0,
                      minWidth: "auto",
                      "&:hover": {
                        bgcolor: "transparent",
                        textDecoration: "underline",
                      },
                    }}
                  >
                    Volver al inicio de sesión
                  </Button>
                </Box>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Box>

      {/* Pie de página inferior izquierdo */}
      <Box
        component="footer"
        sx={{
          width: "100%",
          px: { xs: 2.5, md: 5 },
          py: 1.75,
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}
        >
          © 2026 nexo · Gestión académica conectada
        </Typography>
      </Box>

      <Snackbar
        open={status === "success"}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity="success"
          variant="filled"
          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          La clave se cambió correctamente. Redirigiendo al inicio de sesión…
        </Alert>
      </Snackbar>
    </Box>
  );
}