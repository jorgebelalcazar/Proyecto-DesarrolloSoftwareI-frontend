import { useEffect, useRef, useState } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import { Link as RouterLink } from "react-router-dom";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { initializeAuth, login } from "../services/authService";
import loginBg from "../assets/login-bg.jpeg";

const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

export default function LoginPage({ onLoginSuccess, onSwitchToRegister }) {
  const captchaRef = useRef(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);

  useEffect(() => {
    initializeAuth();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!captchaToken) {
      setError("Completa el reCAPTCHA para continuar.");
      return;
    }

    setLoading(true);
    try {
      const result = await login({ email: email.trim(), password, captchaToken });
      setSession(result);
      setPassword("");
      onLoginSuccess?.(result);
    } catch (requestError) {
      const status = requestError.response?.status;
      if (status === 401) {
        setError("No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.");
      } else if (requestError.response) {
        setError("El servidor no pudo procesar el inicio de sesión. Intenta más tarde.");
      } else {
        setError("No fue posible conectar con el servidor. Verifica que esté disponible.");
      }
      setSession(null);
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      captchaRef.current?.reset();
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        bgcolor: "#f4f7fb",
        fontFamily: FONT_FAMILY,
      }}
    >
      {/* Panel izquierdo con la imagen abstracta (visible desde md) */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          width: { md: "46%", lg: "50%" },
          position: "relative",
          backgroundImage: `url(${loginBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 5,
          color: "#ffffff",
        }}
      >
        {/* Identidad superior */}
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              bgcolor: "rgba(255, 255, 255, 0.16)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LayersRoundedIcon sx={{ fontSize: 20, color: "#ffffff" }} />
          </Box>
          <Box>
            <Typography
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 800,
                fontSize: "1.1rem",
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
              }}
            >
              Nexo
            </Typography>
            <Typography
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 600,
                fontSize: "0.62rem",
                letterSpacing: "0.08em",
                opacity: 0.85,
                mt: 0.2,
              }}
            >
              CONGRESOS ACADÉMICOS
            </Typography>
          </Box>
        </Stack>

        {/* Mensaje institucional inferior */}
        <Box sx={{ maxWidth: 420 }}>
          <Typography
            variant="h4"
            sx={{
              fontFamily: FONT_FAMILY,
              fontWeight: 800,
              fontSize: "1.85rem",
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
              mb: 1.5,
            }}
          >
            Gestión académica conectada en un solo lugar.
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontFamily: FONT_FAMILY,
              color: "rgba(255, 255, 255, 0.82)",
              lineHeight: 1.6,
            }}
          >
            Administra ponencias, evaluaciones por pares, programación de salas y
            avales científicos de forma centralizada.
          </Typography>
        </Box>
      </Box>

      {/* Panel derecho con el formulario */}
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          minHeight: "100dvh",
        }}
      >
        {/* Barra superior pública (solo visible en móvil/tablet) */}
        <Box
          component="header"
          sx={{
            display: { xs: "flex", md: "none" },
            width: "100%",
            bgcolor: "#ffffff",
            borderBottom: "1px solid #e2e8f0",
            px: 2.5,
            py: 1.5,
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
                  fontWeight: 800,
                  color: "#0f172a",
                  lineHeight: 1.15,
                  fontSize: "1.05rem",
                  letterSpacing: "-0.02em",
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

        {/* Contenedor central de la tarjeta */}
        <Box
          sx={{
            flexGrow: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 2, sm: 4 },
            py: 2.5,
          }}
        >
          <Card
            elevation={0}
            sx={{
              width: "100%",
              maxWidth: 480,
              border: "1px solid #e2e8f0",
              borderRadius: 4,
              bgcolor: "#ffffff",
              boxShadow: "0 4px 24px rgba(15, 23, 42, 0.04)",
            }}
          >
            <CardContent
              sx={{
                p: { xs: 3.5, sm: 4.5 },
                "&:last-child": { pb: { xs: 3.5, sm: 4 } },
              }}
            >
              <Stack spacing={2.5}>
                {/* Encabezado de la tarjeta */}
                <Box>
                  <Box
                    component="span"
                    sx={{
                      display: "inline-block",
                      px: 1.5,
                      py: 0.35,
                      borderRadius: 1.5,
                      bgcolor: "#eff6ff",
                      color: "#245CD6",
                      fontFamily: FONT_FAMILY,
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      mb: 1.25,
                    }}
                  >
                    Sistema de Gestión
                  </Box>
                  <Typography
                    variant="h4"
                    component="h1"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 800,
                      color: "#0f172a",
                      fontSize: "1.8rem",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    Iniciar sesión
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                  >
                    Ingresa tus credenciales para acceder a tu cuenta.
                  </Typography>
                </Box>

                {session ? (
                  <Alert severity="success" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
                    Sesión iniciada correctamente.
                    {session.user?.nombre ? ` Bienvenido, ${session.user.nombre}.` : ""}
                    {session.roles.length > 0 && (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1 }}>
                        {session.roles.map((role) => (
                          <Chip key={role} size="small" label={role} />
                        ))}
                      </Box>
                    )}
                  </Alert>
                ) : (
                  <Box component="form" onSubmit={submit} noValidate>
                    <Stack spacing={2.25}>
                      {/* Campo Correo electrónico */}
                      <Box>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="login-email"
                          sx={{
                            display: "block",
                            fontFamily: FONT_FAMILY,
                            fontWeight: 600,
                            color: "#1e293b",
                            mb: 0.65,
                            fontSize: "0.8rem",
                          }}
                        >
                          Correo electrónico <Box component="span">*</Box>
                        </Typography>
                        <TextField
                          id="login-email"
                          required
                          fullWidth
                          size="small"
                          type="email"
                          placeholder="nombre@ejemplo.com"
                          autoComplete="username"
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            if (error) setError("");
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
                            "& input": {
                              fontFamily: FONT_FAMILY,
                              py: 1.2,
                              fontSize: "0.9rem",
                            },
                          }}
                        />
                      </Box>

                      {/* Campo Contraseña */}
                      <Box>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="login-password"
                          sx={{
                            display: "block",
                            fontFamily: FONT_FAMILY,
                            fontWeight: 600,
                            color: "#1e293b",
                            mb: 0.65,
                            fontSize: "0.8rem",
                          }}
                        >
                          Contraseña <Box component="span">*</Box>
                        </Typography>
                        <TextField
                          id="login-password"
                          required
                          fullWidth
                          size="small"
                          placeholder="Ingresa tu contraseña"
                          type={passwordVisible ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            if (error) setError("");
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
                            "& input": {
                              fontFamily: FONT_FAMILY,
                              py: 1.2,
                              fontSize: "0.9rem",
                            },
                          }}
                          slotProps={{
                            input: {
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton
                                    aria-label={
                                      passwordVisible
                                        ? "Ocultar contraseña"
                                        : "Mostrar contraseña"
                                    }
                                    onClick={() =>
                                      setPasswordVisible((visible) => !visible)
                                    }
                                    edge="end"
                                    size="small"
                                    sx={{ color: "#64748b" }}
                                  >
                                    {passwordVisible ? (
                                      <VisibilityOffOutlinedIcon fontSize="small" />
                                    ) : (
                                      <VisibilityOutlinedIcon fontSize="small" />
                                    )}
                                  </IconButton>
                                </InputAdornment>
                              ),
                            },
                          }}
                        />
                      </Box>

                      {/* Verificación de seguridad (reCAPTCHA) */}
                      <Box>
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            fontFamily: FONT_FAMILY,
                            fontWeight: 600,
                            color: "#1e293b",
                            mb: 0.65,
                            fontSize: "0.8rem",
                          }}
                        >
                          Verificación de seguridad
                        </Typography>

                        {siteKey ? (
                          <Box
                            sx={{
                              py: 1.15,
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
                              ref={captchaRef}
                              sitekey={siteKey}
                              onChange={(token) => {
                                setCaptchaToken(token);
                                setError("");
                              }}
                              onExpired={() => setCaptchaToken(null)}
                              onErrored={() => {
                                setCaptchaToken(null);
                                setError(
                                  "No se pudo cargar reCAPTCHA. Actualiza la página o inténtalo más tarde."
                                );
                              }}
                            />
                          </Box>
                        ) : (
                          <Alert severity="warning" sx={{ borderRadius: 2 }}>
                            Falta configurar <code>VITE_RECAPTCHA_SITE_KEY</code> para
                            habilitar el inicio de sesión.
                          </Alert>
                        )}
                      </Box>

                      <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={
                          !siteKey ||
                          !captchaToken ||
                          !email.trim() ||
                          !password ||
                          loading
                        }
                        sx={{
                          fontFamily: FONT_FAMILY,
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: "0.95rem",
                          letterSpacing: "-0.01em",
                          borderRadius: 2,
                          py: 1.3,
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
                        {loading ? "Verificando…" : "Ingresar"}
                      </Button>
                    </Stack>
                  </Box>
                )}

                {!session && (
                  <Box sx={{ width: "100%", textAlign: "center", pt: 0.25 }}>
                    <Button
                      component={RouterLink}
                      to="/recuperacion"
                      variant="text"
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        color: "#245CD6",
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        p: 0,
                        minWidth: "auto",
                        "&:hover": {
                          bgcolor: "transparent",
                          textDecoration: "underline",
                        },
                      }}
                    >
                      ¿Olvidaste tu contraseña?
                    </Button>

                    {onSwitchToRegister && (
                      <>
                        <Divider sx={{ width: "100%", borderColor: "#f1f5f9", my: 1.75 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            display: "block",
                            fontFamily: FONT_FAMILY,
                            textAlign: "center",
                            color: "#64748b",
                          }}
                        >
                          ¿Eres autor nuevo?{" "}
                          <Box
                            component="button"
                            type="button"
                            onClick={onSwitchToRegister}
                            sx={{
                              border: 0,
                              background: "none",
                              p: 0,
                              color: "#245CD6",
                              fontWeight: 700,
                              fontSize: "inherit",
                              fontFamily: FONT_FAMILY,
                              cursor: "pointer",
                              "&:hover": { textDecoration: "underline" },
                            }}
                          >
                            Regístrate aquí
                          </Box>
                        </Typography>
                      </>
                    )}
                  </Box>
                )}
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
      </Box>

      {/* Notificación flotante de error en esquina inferior derecha */}
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={5000}
        onClose={() => setError("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setError("")}
          severity="error"
          variant="filled"
          sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
}