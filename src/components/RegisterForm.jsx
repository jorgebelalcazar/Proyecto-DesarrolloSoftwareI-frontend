import { useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link as RouterLink } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import { registerSchema } from "../validations/registerSchema";
import loginBg from "../assets/login-bg.jpeg";

const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const API_ROOT = API_URL.endsWith("/api") ? API_URL : `${API_URL}/api`;
const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const inputSx = {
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
    py: 1.15,
    fontSize: "0.9rem",
  },
  "& .MuiFormHelperText-root": {
    fontFamily: FONT_FAMILY,
    mx: 0.25,
  },
};

const labelSx = {
  display: "block",
  fontFamily: FONT_FAMILY,
  fontWeight: 600,
  color: "#1e293b",
  mb: 0.6,
  fontSize: "0.8rem",
};

const sectionTitleSx = {
  fontFamily: FONT_FAMILY,
  fontWeight: 700,
  fontSize: "0.78rem",
  color: "#245CD6",
  letterSpacing: "0.02em",
  textTransform: "uppercase",
};

export default function RegisterForm({ onSwitchToLogin }) {
  const recaptchaRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      nombreCompleto: "",
      apellidos: "",
      email: "",
      institucion: "",
      pais: "",
      password: "",
      confirmPassword: "",
      aceptaTratamientoDatos: false,
      recaptchaToken: "",
    },
  });

  const handleRecaptchaChange = (token) => {
    setValue("recaptchaToken", token || "", {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      correo: data.email.trim(),
      nombres: data.nombreCompleto.trim(),
      apellidos: data.apellidos.trim(),
      afiliacion: data.institucion.trim(),
      pais: data.pais.trim(),
      clave: data.password,
      confirmacion_clave: data.confirmPassword,
      acepta_tratamiento_datos: data.aceptaTratamientoDatos,
      captcha: data.recaptchaToken,
    };

    try {
      const response = await axios.post(`${API_ROOT}/usuarios/registro-autor/`, payload, {
        headers: { "Content-Type": "application/json" },
      });

      setFeedback({
        type: "success",
        message: response.data?.message || "Registro completado con éxito.",
      });
      reset();
      recaptchaRef.current?.reset();
    } catch (error) {
      const responseErrors = error.response?.data;
      const backendMsg =
        responseErrors?.detail ||
        responseErrors?.message ||
        Object.values(responseErrors || {}).flat().join(" ") ||
        "No se pudo completar el registro. Verifica tus datos o intenta más tarde.";

      setFeedback({
        type: "error",
        message: backendMsg,
      });
      setValue("recaptchaToken", "", { shouldValidate: true });
      recaptchaRef.current?.reset();
    } finally {
      setSubmitting(false);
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
          position: "sticky",
          top: 0,
          height: "100dvh",
          backgroundImage: `url(${loginBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 5,
          color: "#ffffff",
          flexShrink: 0,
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
            Crea tu cuenta de autor para postular ponencias, hacer seguimiento a
            tus evaluaciones y recibir avales científicos.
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
            py: 3,
          }}
        >
          <Card
            elevation={0}
            sx={{
              width: "100%",
              maxWidth: 560,
              border: "1px solid #e2e8f0",
              borderRadius: 4,
              bgcolor: "#ffffff",
              boxShadow: "0 4px 24px rgba(15, 23, 42, 0.04)",
            }}
          >
            <CardContent
              sx={{
                p: { xs: 3, sm: 4 },
                "&:last-child": { pb: { xs: 3, sm: 3.75 } },
              }}
            >
              <Stack spacing={2.25}>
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
                      fontSize: "1.75rem",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    Registro de Autor
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
                  >
                    Crea tu cuenta para postular artículos a la conferencia.
                  </Typography>
                </Box>

                {feedback && (
                  <Alert
                    severity={feedback.type}
                    sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
                  >
                    {feedback.message}
                  </Alert>
                )}

                <Box component="form" onSubmit={(event) => handleSubmit(onSubmit)(event)} noValidate>
                  <Stack spacing={2}>
                    {/* Sección 1: Datos del Perfil */}
                    <Typography sx={sectionTitleSx}>1. Datos del perfil</Typography>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.75}>
                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-nombres"
                          sx={labelSx}
                        >
                          Nombres <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="nombreCompleto"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-nombres"
                              fullWidth
                              size="small"
                              placeholder="Tus nombres"
                              error={!!errors.nombreCompleto}
                              helperText={errors.nombreCompleto?.message}
                              sx={inputSx}
                            />
                          )}
                        />
                      </Box>

                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-apellidos"
                          sx={labelSx}
                        >
                          Apellidos <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="apellidos"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-apellidos"
                              fullWidth
                              size="small"
                              placeholder="Tus apellidos"
                              error={!!errors.apellidos}
                              helperText={errors.apellidos?.message}
                              sx={inputSx}
                            />
                          )}
                        />
                      </Box>
                    </Stack>

                    <Box>
                      <Typography
                        variant="caption"
                        component="label"
                        htmlFor="register-email"
                        sx={labelSx}
                      >
                        Correo electrónico <Box component="span">*</Box>
                      </Typography>
                      <Controller
                        name="email"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            id="register-email"
                            fullWidth
                            size="small"
                            type="email"
                            placeholder="nombre@ejemplo.com"
                            error={!!errors.email}
                            helperText={errors.email?.message}
                            sx={inputSx}
                          />
                        )}
                      />
                    </Box>

                    {/* Sección 2: Afiliación y Ubicación */}
                    <Typography sx={{ ...sectionTitleSx, pt: 0.5 }}>
                      2. Afiliación y ubicación
                    </Typography>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.75}>
                      <Box sx={{ flex: 1.4 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-institucion"
                          sx={labelSx}
                        >
                          Afiliación institucional <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="institucion"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-institucion"
                              fullWidth
                              size="small"
                              placeholder="Universidad o entidad"
                              error={!!errors.institucion}
                              helperText={errors.institucion?.message}
                              sx={inputSx}
                            />
                          )}
                        />
                      </Box>

                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-pais"
                          sx={labelSx}
                        >
                          País <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="pais"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-pais"
                              fullWidth
                              size="small"
                              placeholder="Ej. Colombia"
                              error={!!errors.pais}
                              helperText={errors.pais?.message}
                              sx={inputSx}
                            />
                          )}
                        />
                      </Box>
                    </Stack>

                    {/* Sección 3: Seguridad de la Cuenta */}
                    <Typography sx={{ ...sectionTitleSx, pt: 0.5 }}>
                      3. Seguridad de la cuenta
                    </Typography>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.75}>
                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-password"
                          sx={labelSx}
                        >
                          Contraseña <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="password"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-password"
                              fullWidth
                              size="small"
                              type={showPassword ? "text" : "password"}
                              placeholder="Mínimo 8 caracteres"
                              error={!!errors.password}
                              helperText={errors.password?.message}
                              sx={inputSx}
                              slotProps={{
                                input: {
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      <IconButton
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        edge="end"
                                        size="small"
                                        aria-label="mostrar u ocultar contraseña"
                                        sx={{ color: "#64748b" }}
                                      >
                                        {showPassword ? (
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
                          )}
                        />
                      </Box>

                      <Box sx={{ flex: 1 }}>
                        <Typography
                          variant="caption"
                          component="label"
                          htmlFor="register-confirm-password"
                          sx={labelSx}
                        >
                          Confirmar contraseña <Box component="span">*</Box>
                        </Typography>
                        <Controller
                          name="confirmPassword"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              id="register-confirm-password"
                              fullWidth
                              size="small"
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder="Repite tu contraseña"
                              error={!!errors.confirmPassword}
                              helperText={errors.confirmPassword?.message}
                              sx={inputSx}
                              slotProps={{
                                input: {
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      <IconButton
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        edge="end"
                                        size="small"
                                        aria-label="mostrar u ocultar confirmación de contraseña"
                                        sx={{ color: "#64748b" }}
                                      >
                                        {showConfirmPassword ? (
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
                          )}
                        />
                      </Box>
                    </Stack>

                    {/* Verificación de seguridad (reCAPTCHA) */}
                    <Box sx={{ pt: 0.25 }}>
                      <Typography variant="caption" sx={labelSx}>
                        Verificación de seguridad
                      </Typography>
                      {SITE_KEY ? (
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
                            ref={recaptchaRef}
                            sitekey={SITE_KEY}
                            onChange={handleRecaptchaChange}
                            onExpired={() => handleRecaptchaChange("")}
                          />
                        </Box>
                      ) : (
                        <Alert severity="warning" sx={{ borderRadius: 2 }}>
                          Falta configurar <strong>VITE_RECAPTCHA_SITE_KEY</strong> en tu archivo <code>.env</code>.
                        </Alert>
                      )}
                    </Box>

                    {/* Checkbox de tratamiento de datos */}
                    <Controller
                      name="aceptaTratamientoDatos"
                      control={control}
                      render={({ field }) => (
                        <Box>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={field.value}
                                onChange={(event) => field.onChange(event.target.checked)}
                                size="small"
                                sx={{
                                  color: "#94a3b8",
                                  "&.Mui-checked": { color: "#245CD6" },
                                }}
                              />
                            }
                            label={
                              <Typography
                                variant="caption"
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  color: "#475569",
                                  fontSize: "0.82rem",
                                }}
                              >
                                Acepto el tratamiento de mis datos personales
                              </Typography>
                            }
                          />
                          {errors.aceptaTratamientoDatos && (
                            <Typography
                              variant="caption"
                              color="error"
                              display="block"
                              sx={{ fontFamily: FONT_FAMILY, ml: 1 }}
                            >
                              {errors.aceptaTratamientoDatos.message}
                            </Typography>
                          )}
                        </Box>
                      )}
                    />

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      disabled={!isValid || submitting}
                      startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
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
                      {submitting ? "Enviando..." : "Registrarse"}
                    </Button>
                  </Stack>
                </Box>

                {/* Enlace para volver al inicio de sesión */}
                <Box sx={{ width: "100%", textAlign: "center" }}>
                  <Divider sx={{ width: "100%", borderColor: "#f1f5f9", mb: 1.75 }} />
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      fontFamily: FONT_FAMILY,
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    ¿Ya tienes una cuenta?{" "}
                    {onSwitchToLogin ? (
                      <Box
                        component="button"
                        type="button"
                        onClick={onSwitchToLogin}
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
                        Inicia sesión aquí
                      </Box>
                    ) : (
                      <Box
                        component={RouterLink}
                        to="/login"
                        sx={{
                          color: "#245CD6",
                          fontWeight: 700,
                          textDecoration: "none",
                          "&:hover": { textDecoration: "underline" },
                        }}
                      >
                        Inicia sesión aquí
                      </Box>
                    )}
                  </Typography>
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
      </Box>
    </Box>
  );
}