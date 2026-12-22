import { useEffect, useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import SaveIcon from "@mui/icons-material/Save";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import { profileSchema } from "../validations/profileSchema";
import { getMyProfile, updateMyProfile } from "../services/profileService";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const labelSx = {
  display: "block",
  fontFamily: FONT_FAMILY,
  fontWeight: 600,
  color: "#1e293b",
  mb: 0.65,
  fontSize: "0.8rem",
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: FONT_FAMILY,
    borderRadius: 2,
    bgcolor: "#ffffff",
    minHeight: 40,
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#245CD6" },
    "&.Mui-disabled": {
      bgcolor: "#f8fafc",
      "& fieldset": { borderColor: "#e2e8f0" },
    },
  },
  "& input": {
    fontFamily: FONT_FAMILY,
    fontSize: "0.88rem",
  },
  "& .MuiFormHelperText-root": {
    fontFamily: FONT_FAMILY,
    mx: 0.5,
  },
};

const primaryBtnSx = {
  fontFamily: FONT_FAMILY,
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.85rem",
  borderRadius: 2,
  bgcolor: "#245CD6",
  boxShadow: "none",
  whiteSpace: "nowrap",
  height: 40,
  px: 2.5,
  "&:hover": { bgcolor: "#1d4ed8", boxShadow: "none" },
  "&.Mui-disabled": {
    bgcolor: "#e2e8f0",
    color: "#64748b",
  },
};

function getInitials(nombres = "", apellidos = "") {
  const first = nombres.trim()[0] || "";
  const last = apellidos.trim()[0] || "";
  return `${first}${last}`.toUpperCase() || "U";
}

export default function ProfileForm() {
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [readonlyMeta, setReadonlyMeta] = useState({
    roles: [],
    especialidades: [],
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    severity: "success",
    message: "",
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    defaultValues: {
      nombres: "",
      apellidos: "",
      correo: "",
      afiliacion: "",
      pais: "",
    },
  });

  // useWatch en vez de watch(): React 19 (React Compiler) puede optimizar
  // el componente, y solo se vuelve a renderizar cuando cambia ese campo.
  const nombresValue = useWatch({ control, name: "nombres" });
  const apellidosValue = useWatch({ control, name: "apellidos" });
  const correoValue = useWatch({ control, name: "correo" });
  const fullName = `${nombresValue || ""} ${apellidosValue || ""}`.trim() || "Usuario";

  useEffect(() => {
    let isMounted = true;

    async function fetchProfile() {
      setLoadingProfile(true);
      setLoadError("");
      try {
        const data = await getMyProfile();
        if (!isMounted) return;

        reset({
          nombres: data.nombres || "",
          apellidos: data.apellidos || "",
          correo: data.correo || data.email || "",
          afiliacion: data.afiliacion || "",
          pais: data.pais || "",
        });

        setReadonlyMeta({
          roles: Array.isArray(data.roles) ? data.roles : [],
          especialidades: Array.isArray(data.especialidades) ? data.especialidades : [],
        });
      } catch (err) {
        if (!isMounted) return;
        setLoadError(
          err.response?.data?.detail ||
            "No se pudieron cargar los datos de tu perfil."
        );
      } finally {
        if (isMounted) setLoadingProfile(false);
      }
    }

    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, [reset]);

  const handleCloseSnackbar = (_, reason) => {
    if (reason === "clickaway") return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const onSubmit = async (formData) => {
    setSaving(true);
    try {
      const updated = await updateMyProfile(formData);

      const syncedValues = {
        nombres: updated?.nombres ?? formData.nombres,
        apellidos: updated?.apellidos ?? formData.apellidos,
        correo: updated?.correo ?? updated?.email ?? formData.correo,
        afiliacion: updated?.afiliacion ?? formData.afiliacion,
        pais: updated?.pais ?? formData.pais,
      };

      reset(syncedValues);

      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          const updatedUser = {
            ...storedUser,
            nombres: syncedValues.nombres,
            apellidos: syncedValues.apellidos,
            nombre: `${syncedValues.nombres} ${syncedValues.apellidos}`.trim(),
            correo: syncedValues.correo,
            email: syncedValues.correo,
          };
          localStorage.setItem("user", JSON.stringify(updatedUser));
        }
      } catch {
        // Ignora errores de parseo en localStorage
      }

      setSnackbar({
        open: true,
        severity: "success",
        message: "Tus datos personales y de afiliación se actualizaron correctamente.",
      });
    } catch (err) {
      const responseData = err.response?.data;
      const errorMsg =
        responseData?.detail ||
        responseData?.message ||
        (responseData && typeof responseData === "object"
          ? Object.values(responseData).flat().join(" ")
          : null) ||
        "Ocurrió un error al guardar los cambios. Intenta nuevamente.";

      setSnackbar({
        open: true,
        severity: "error",
        message: errorMsg,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loadingProfile) {
    return (
      <Box
        sx={{
          bgcolor: "#f8fafc",
          minHeight: "calc(100dvh - 68px)",
          display: "grid",
          placeItems: "center",
          py: 6,
        }}
      >
        <Stack spacing={1.5} alignItems="center">
          <CircularProgress size={30} sx={{ color: "#245CD6" }} />
          <Typography variant="body2" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
            Cargando información del perfil...
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
      <Container maxWidth="xl">
        <Stack spacing={3}>
          {/* Breadcrumb y encabezado */}
          <Box>
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ mb: 0.75, color: "#64748b" }}
            >
              <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
                Cuenta
              </Typography>
              <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
              <Typography
                variant="caption"
                sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
              >
                Mi perfil
              </Typography>
            </Stack>

            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontFamily: FONT_FAMILY,
                fontWeight: 800,
                color: "#0f172a",
                fontSize: { xs: "1.6rem", md: "1.9rem" },
                letterSpacing: "-0.02em",
              }}
            >
              Mi perfil y afiliación
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
            >
              Consulta y actualiza tu información personal y académica en la plataforma.
            </Typography>
          </Box>

          {loadError && (
            <Alert severity="error" sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}>
              {loadError}
            </Alert>
          )}

          <Grid container spacing={3} alignItems="flex-start">
            {/* COLUMNA IZQUIERDA: RESUMEN Y DATOS DE SOLO LECTURA */}
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: "1px solid #e2e8f0",
                  bgcolor: "#ffffff",
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Stack spacing={2.5}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar
                        sx={{
                          width: 52,
                          height: 52,
                          bgcolor: "#245CD6",
                          color: "#ffffff",
                          fontFamily: FONT_FAMILY,
                          fontWeight: 700,
                          fontSize: "1.1rem",
                        }}
                      >
                        {getInitials(nombresValue, apellidosValue)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="h6"
                          noWrap
                          sx={{
                            fontFamily: FONT_FAMILY,
                            fontWeight: 700,
                            color: "#0f172a",
                            fontSize: "1.05rem",
                            lineHeight: 1.25,
                          }}
                        >
                          {fullName}
                        </Typography>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ fontFamily: FONT_FAMILY, color: "#64748b", fontSize: "0.85rem" }}
                        >
                          {correoValue || "Sin correo registrado"}
                        </Typography>
                      </Box>
                    </Stack>

                    <Divider sx={{ borderColor: "#f1f5f9" }} />

                    {readonlyMeta.roles.length > 0 && (
                      <Box>
                        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
                          <BadgeOutlinedIcon sx={{ fontSize: 16, color: "#64748b" }} />
                          <Typography
                            variant="caption"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              color: "#475569",
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                            }}
                          >
                            Roles asignados
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                          {readonlyMeta.roles.map((rol, idx) => {
                            const label = typeof rol === "string" ? rol : rol?.nombre || "";
                            return (
                              <Chip
                                key={idx}
                                label={label}
                                size="small"
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  fontWeight: 600,
                                  fontSize: "0.75rem",
                                  bgcolor: "#eff6ff",
                                  color: "#245CD6",
                                  border: "1px solid #dbeafe",
                                }}
                              />
                            );
                          })}
                        </Stack>
                      </Box>
                    )}

                    {readonlyMeta.especialidades.length > 0 && (
                      <Box>
                        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1 }}>
                          <LocalOfferOutlinedIcon sx={{ fontSize: 16, color: "#64748b" }} />
                          <Typography
                            variant="caption"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              color: "#475569",
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                            }}
                          >
                            Líneas temáticas vinculadas
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                          {readonlyMeta.especialidades.map((esp, idx) => {
                            const label = typeof esp === "string" ? esp : esp?.nombre || "";
                            return (
                              <Chip
                                key={idx}
                                label={label}
                                size="small"
                                variant="outlined"
                                sx={{
                                  fontFamily: FONT_FAMILY,
                                  fontWeight: 500,
                                  fontSize: "0.75rem",
                                  borderColor: "#cbd5e1",
                                  color: "#334155",
                                  bgcolor: "#f8fafc",
                                }}
                              />
                            );
                          })}
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* COLUMNA DERECHA: FORMULARIOS EDITABLES */}
            <Grid size={{ xs: 12, lg: 8 }}>
              <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
                <Stack spacing={3}>
                  {/* Tarjeta: Datos personales */}
                  <Card
                    elevation={0}
                    sx={{
                      borderRadius: 3,
                      border: "1px solid #e2e8f0",
                      bgcolor: "#ffffff",
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Stack spacing={2.5}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: 2,
                              bgcolor: "#eff6ff",
                              color: "#245CD6",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <PersonOutlineRoundedIcon fontSize="small" />
                          </Box>
                          <Typography
                            variant="h6"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              color: "#0f172a",
                              fontSize: "1.05rem",
                            }}
                          >
                            Datos personales
                          </Typography>
                        </Stack>

                        <Grid container spacing={2}>
                          <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="caption" sx={labelSx}>
                              Nombres *
                            </Typography>
                            <Controller
                              name="nombres"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  fullWidth
                                  size="small"
                                  disabled={saving}
                                  placeholder="Tus nombres"
                                  error={!!errors.nombres}
                                  helperText={errors.nombres?.message}
                                  sx={inputSx}
                                />
                              )}
                            />
                          </Grid>

                          <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="caption" sx={labelSx}>
                              Apellidos *
                            </Typography>
                            <Controller
                              name="apellidos"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  fullWidth
                                  size="small"
                                  disabled={saving}
                                  placeholder="Tus apellidos"
                                  error={!!errors.apellidos}
                                  helperText={errors.apellidos?.message}
                                  sx={inputSx}
                                />
                              )}
                            />
                          </Grid>

                          <Grid size={{ xs: 12 }}>
                            <Typography variant="caption" sx={labelSx}>
                              Correo electrónico
                            </Typography>
                            <Controller
                              name="correo"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  fullWidth
                                  size="small"
                                  disabled
                                  type="email"
                                  error={!!errors.correo}
                                  helperText={errors.correo?.message || "El correo electrónico no se puede modificar desde aquí."}
                                  sx={inputSx}
                                />
                              )}
                            />
                          </Grid>
                        </Grid>
                      </Stack>
                    </CardContent>
                  </Card>

                  {/* Tarjeta: Datos de afiliación */}
                  <Card
                    elevation={0}
                    sx={{
                      borderRadius: 3,
                      border: "1px solid #e2e8f0",
                      bgcolor: "#ffffff",
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Stack spacing={2.5}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: 2,
                              bgcolor: "#eff6ff",
                              color: "#245CD6",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <SchoolOutlinedIcon fontSize="small" />
                          </Box>
                          <Typography
                            variant="h6"
                            sx={{
                              fontFamily: FONT_FAMILY,
                              fontWeight: 700,
                              color: "#0f172a",
                              fontSize: "1.05rem",
                            }}
                          >
                            Datos de afiliación
                          </Typography>
                        </Stack>

                        <Grid container spacing={2}>
                          <Grid size={{ xs: 12, sm: 7 }}>
                            <Typography variant="caption" sx={labelSx}>
                              Institución / Universidad *
                            </Typography>
                            <Controller
                              name="afiliacion"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  fullWidth
                                  size="small"
                                  disabled={saving}
                                  placeholder="Ej. Universidad Santiago de Cali"
                                  error={!!errors.afiliacion}
                                  helperText={errors.afiliacion?.message}
                                  sx={inputSx}
                                />
                              )}
                            />
                          </Grid>

                          <Grid size={{ xs: 12, sm: 5 }}>
                            <Typography variant="caption" sx={labelSx}>
                              País *
                            </Typography>
                            <Controller
                              name="pais"
                              control={control}
                              render={({ field }) => (
                                <TextField
                                  {...field}
                                  fullWidth
                                  size="small"
                                  disabled={saving}
                                  placeholder="Ej. Colombia"
                                  error={!!errors.pais}
                                  helperText={errors.pais?.message}
                                  sx={inputSx}
                                />
                              )}
                            />
                          </Grid>
                        </Grid>

                        <Box sx={{ display: "flex", justifyContent: "flex-end", width: "100%", pt: 0.5 }}>
                          <Button
                            type="submit"
                            variant="contained"
                            size="small"
                            disabled={!isValid || !isDirty || saving}
                            startIcon={
                              saving ? (
                                <CircularProgress size={16} color="inherit" />
                              ) : (
                                <SaveIcon sx={{ fontSize: "18px !important" }} />
                              )
                            }
                            sx={{ ...primaryBtnSx, width: { xs: "100%", sm: "auto" } }}
                          >
                            {saving ? "Guardando..." : "Guardar cambios"}
                          </Button>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                </Stack>
              </Box>
            </Grid>
          </Grid>

          {/* Pie de página */}
          <Box sx={{ mt: 2, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
              © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
            </Typography>
          </Box>
        </Stack>
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4500}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%", fontFamily: FONT_FAMILY, borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}