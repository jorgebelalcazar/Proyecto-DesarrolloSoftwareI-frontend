import { useRef, useState } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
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
import { requestRecoveryPin } from "../api/recovery.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

export default function RequestPinPage({ navigate }) {
  const [email, setEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const recaptchaRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError("Escribe un correo electrónico válido, por ejemplo nombre@correo.com.");
      setStatus("error");
      return;
    }

    if (!captchaToken) {
      setError("Por favor completa la verificación reCAPTCHA antes de continuar.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("loading");

    try {
      await requestRecoveryPin(normalizedEmail, captchaToken);
      window.sessionStorage.setItem("hu06-recovery-email", normalizedEmail);
      setStatus("success");
      window.setTimeout(() => navigate("/recuperacion/pin"), 900);
    } catch (requestError) {
      setError(requestError.message);
      setStatus("error");
      setCaptchaToken("");
      recaptchaRef.current?.reset();
    }
  }

  const isLoading = status === "loading";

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
              {/* Indicador de pasos */}
              <Box
                aria-label="Paso 1 de 3"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: { xs: 1, sm: 1.5 },
                }}
              >
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#245CD6",
                      color: "#ffffff",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    1
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 700,
                      color: "#245CD6",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    SOLICITAR
                  </Typography>
                </Stack>

                <Box sx={{ flexGrow: 1, height: "1px", bgcolor: "#e2e8f0" }} />

                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#f1f5f9",
                      color: "#64748b",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    2
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 600,
                      color: "#94a3b8",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    VERIFICAR
                  </Typography>
                </Stack>

                <Box sx={{ flexGrow: 1, height: "1px", bgcolor: "#e2e8f0" }} />

                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      bgcolor: "#f1f5f9",
                      color: "#64748b",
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
                      fontWeight: 600,
                      color: "#94a3b8",
                      fontSize: "0.68rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    NUEVA CLAVE
                  </Typography>
                </Stack>
              </Box>

              {/* Encabezado */}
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
                  <LockOutlinedIcon sx={{ fontSize: 14 }} />
                  Recuperación de cuenta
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
                  ¿Olvidaste tu contraseña?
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
                  Escribe el correo asociado a tu cuenta y te enviaremos un código de
                  verificación para continuar.
                </Typography>
              </Box>

              {/* Formulario */}
              <Box component="form" onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography
                      variant="caption"
                      component="label"
                      htmlFor="recovery-email"
                      sx={{
                        display: "block",
                        fontFamily: FONT_FAMILY,
                        fontWeight: 600,
                        color: "#1e293b",
                        mb: 0.85,
                        fontSize: "0.8rem",
                      }}
                    >
                      Correo electrónico <Box component="span">*</Box>
                    </Typography>
                    <TextField
                      id="recovery-email"
                      name="correo"
                      type="email"
                      required
                      fullWidth
                      size="small"
                      placeholder="nombre@ejemplo.com"
                      autoComplete="email"
                      inputMode="email"
                      inputProps={{ maxLength: 254 }}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (status === "error") {
                          setStatus("idle");
                          setError("");
                        }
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
                        "& input": {
                          fontFamily: FONT_FAMILY,
                          py: 1.25,
                          fontSize: "0.92rem",
                        },
                      }}
                    />
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        fontFamily: FONT_FAMILY,
                        fontWeight: 600,
                        color: "#1e293b",
                        mb: 0.85,
                        fontSize: "0.8rem",
                      }}
                    >
                      Verificación de seguridad
                    </Typography>

                    {SITE_KEY ? (
                      <Box
                        sx={{
                          py: 1.25,
                          px: 1.5,
                          borderRadius: 2.5,
                          bgcolor: "#f1f5fb",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          overflow: "hidden",
                        }}
                      >
                        <ReCAPTCHA
                          ref={recaptchaRef}
                          sitekey={SITE_KEY}
                          onChange={(token) => {
                            setCaptchaToken(token || "");
                            if (status === "error") {
                              setStatus("idle");
                              setError("");
                            }
                          }}
                          onExpired={() => setCaptchaToken("")}
                        />
                      </Box>
                    ) : (
                      <Alert severity="warning" sx={{ borderRadius: 2 }}>
                        Falta configurar <code>VITE_RECAPTCHA_SITE_KEY</code> en el archivo{" "}
                        <code>.env</code>.
                      </Alert>
                    )}
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={isLoading || status === "success"}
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
                      ? "Enviando código…"
                      : status === "success"
                      ? "Continuando…"
                      : "Enviar código"}
                  </Button>
                </Stack>
              </Box>

              {/* Pie dentro de la tarjeta */}
              <Box sx={{ width: "100%", textAlign: "center", pt: 0.5 }}>
                <Divider sx={{ width: "100%", borderColor: "#f1f5f9", mb: 2 }} />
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

      {/* Notificaciones flotantes en la esquina inferior derecha */}
      <Snackbar
        open={status === "error"}
        autoHideDuration={5000}
        onClose={() => setStatus("idle")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setStatus("idle")}
          severity="error"
          variant="filled"
          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          {error}
        </Alert>
      </Snackbar>

      <Snackbar
        open={status === "success"}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity="success"
          variant="filled"
          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          Solicitud recibida. Si existe una cuenta, enviaremos el código al correo
          indicado.
        </Alert>
      </Snackbar>
    </Box>
  );
}