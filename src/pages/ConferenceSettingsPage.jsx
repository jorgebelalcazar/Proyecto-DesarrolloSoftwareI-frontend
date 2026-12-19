import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import NavigateNextRoundedIcon from "@mui/icons-material/NavigateNextRounded";
import { apiClient, getErrorMessage } from "../services/authService.js";
import ConferenceRubricEditor from "../components/ConferenceRubricEditor.jsx";

const FONT_FAMILY = "'Inter', system-ui, -apple-system, sans-serif";

const camposFecha = [
  ["limite_postulacion", "Límite de postulación", "datetime-local"],
  ["limite_revision", "Límite de revisión", "datetime-local"],
  ["limite_correccion", "Límite de corrección", "datetime-local"],
  ["limite_version_final", "Límite de versión final", "datetime-local"],
  ["fecha_inicio_evento", "Inicio del evento", "date"],
  ["fecha_fin_evento", "Fin del evento", "date"],
];

const esquema = z
  .object({
    nombre: z.string().trim().min(1, "El nombre es obligatorio"),
    ...Object.fromEntries(
      camposFecha.map(([campo, etiqueta]) => [
        campo,
        z.string().min(1, `${etiqueta} es obligatoria`),
      ])
    ),
  })
  .superRefine((valores, contexto) => {
    for (let indice = 1; indice < 4; indice += 1) {
      const [actual] = camposFecha[indice];
      const [anterior, etiquetaAnterior] = camposFecha[indice - 1];
      if (valores[actual] <= valores[anterior]) {
        contexto.addIssue({
          code: "custom",
          path: [actual],
          message: `Debe ser posterior a ${etiquetaAnterior.toLowerCase()}.`,
        });
      }
    }
    if (valores.fecha_inicio_evento <= valores.limite_version_final.slice(0, 10)) {
      contexto.addIssue({
        code: "custom",
        path: ["fecha_inicio_evento"],
        message: "El evento debe comenzar después del límite de versión final.",
      });
    }
    if (valores.fecha_fin_evento < valores.fecha_inicio_evento) {
      contexto.addIssue({
        code: "custom",
        path: ["fecha_fin_evento"],
        message: "Debe ser igual o posterior al inicio del evento.",
      });
    }
  });

function valorLocal(campo, valor) {
  if (!valor) return "";
  if (campo.startsWith("fecha_")) return String(valor).slice(0, 10);
  return dayjs(valor).format("YYYY-MM-DDTHH:mm");
}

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

export default function ConferenceSettingsPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [conferenceId, setConferenceId] = useState(null);
  const [conferenceMeta, setConferenceMeta] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: "",
      ...Object.fromEntries(camposFecha.map(([campo]) => [campo, ""])),
    },
  });

  useEffect(() => {
    apiClient
      .get("/api/conferencias/vigente/")
      .then(({ data }) => {
        setConferenceId(data.id);
        setConferenceMeta({
          id: data.id,
          nombre: data.nombre,
          limite_postulacion: data.limite_postulacion,
        });
        reset({
          nombre: data.nombre,
          ...Object.fromEntries(
            camposFecha.map(([campo]) => [campo, valorLocal(campo, data[campo])])
          ),
        });
      })
      .catch((error) => {
        if (error.response?.status !== 404) {
          setMensaje({ tipo: "error", texto: getErrorMessage(error) });
        }
      });
  }, [reset]);

  const guardar = async (valores) => {
    setMensaje(null);
    const datos = { ...valores };
    camposFecha
      .filter(([campo]) => campo.startsWith("limite_"))
      .forEach(([campo]) => {
        datos[campo] = `${valores[campo]}:00-05:00`;
      });
    try {
      const respuesta = conferenceId
        ? await apiClient.put(`/api/conferencias/${conferenceId}/`, datos)
        : await apiClient.post("/api/conferencias/", datos);
      setConferenceId(respuesta.data.id);
      setConferenceMeta({
        id: respuesta.data.id,
        nombre: respuesta.data.nombre,
        limite_postulacion: respuesta.data.limite_postulacion,
      });
      setMensaje({
        tipo: "success",
        texto: "El calendario de la conferencia quedó guardado.",
      });
    } catch (error) {
      const errores = error.response?.data;
      setMensaje({
        tipo: "error",
        texto:
          typeof errores === "object"
            ? Object.values(errores).flat().join(" ")
            : getErrorMessage(error),
      });
    }
  };

  const renderDateField = ([campo, etiqueta, tipo]) => (
    <Box key={campo} sx={{ flex: 1 }}>
      <Typography variant="caption" component="label" htmlFor={`cfg-${campo}`} sx={labelSx}>
        {etiqueta} <Box component="span">*</Box>
      </Typography>
      <TextField
        id={`cfg-${campo}`}
        type={tipo}
        fullWidth
        size="small"
        required
        {...register(campo)}
        error={Boolean(errors[campo])}
        helperText={
          errors[campo]?.message ||
          (tipo === "datetime-local" ? "Hora Colombia (America/Bogota)" : "")
        }
        slotProps={{
          htmlInput: tipo === "datetime-local" ? { step: 60 } : undefined,
        }}
        sx={inputSx}
      />
    </Box>
  );

  return (
    <Box sx={{ bgcolor: "#f8fafc", minHeight: "calc(100dvh - 68px)", py: 4 }}>
      <Container maxWidth="xl">
        {/* Breadcrumb y encabezado */}
        <Box sx={{ mb: 2.5 }}>
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            sx={{ mb: 0.75, color: "#64748b" }}
          >
            <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, fontWeight: 500 }}>
              Administración
            </Typography>
            <NavigateNextRoundedIcon sx={{ fontSize: 15, color: "#94a3b8" }} />
            <Typography
              variant="caption"
              sx={{ fontFamily: FONT_FAMILY, fontWeight: 600, color: "#0f172a" }}
            >
              Configuración de eventos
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
            Configuración de eventos
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: FONT_FAMILY, color: "#64748b", mt: 0.5 }}
          >
            Administra los plazos oficiales en hora de Colombia y la rúbrica de arbitraje científico.
          </Typography>
        </Box>

        {/* Pestañas */}
        <Box sx={{ borderBottom: "1px solid #e2e8f0", mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={(_, newValue) => setActiveTab(newValue)}
            sx={{
              "& .MuiTabs-indicator": {
                bgcolor: "#245CD6",
                height: 2.5,
                borderRadius: "2px 2px 0 0",
              },
              "& .MuiTab-root": {
                fontFamily: FONT_FAMILY,
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.9rem",
                color: "#64748b",
                minHeight: 46,
                px: 2,
                "&.Mui-selected": {
                  color: "#245CD6",
                },
              },
            }}
          >
            <Tab
              icon={<CalendarMonthOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="Calendario de la conferencia"
            />
            {conferenceMeta?.id && (
              <Tab
                icon={<FactCheckOutlinedIcon fontSize="small" />}
                iconPosition="start"
                label="Rúbrica de evaluación"
              />
            )}
          </Tabs>
        </Box>

        {/* Contenido Tab 1: Calendario */}
        {activeTab === 0 && (
          <Paper
            component="section"
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 4 },
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#ffffff",
            }}
          >
            <Stack spacing={3}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: "#eff6ff",
                    color: "#245CD6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CalendarMonthOutlinedIcon fontSize="small" />
                </Box>
                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontFamily: FONT_FAMILY,
                      fontWeight: 700,
                      color: "#0f172a",
                      fontSize: "1.1rem",
                      lineHeight: 1.25,
                    }}
                  >
                    Calendario de la conferencia
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: FONT_FAMILY, color: "#64748b", fontSize: "0.85rem" }}
                  >
                    Configura los plazos en hora de Colombia y las fechas del evento.
                  </Typography>
                </Box>
              </Stack>

              {mensaje && (
                <Alert
                  severity={mensaje.tipo}
                  sx={{ fontFamily: FONT_FAMILY, borderRadius: 2 }}
                >
                  {mensaje.texto}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit(guardar)} noValidate>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography
                      variant="caption"
                      component="label"
                      htmlFor="cfg-nombre"
                      sx={labelSx}
                    >
                      Nombre de la conferencia <Box component="span">*</Box>
                    </Typography>
                    <TextField
                      id="cfg-nombre"
                      fullWidth
                      size="small"
                      required
                      placeholder="Ej. Conferencia NEXO 2026"
                      {...register("nombre")}
                      error={Boolean(errors.nombre)}
                      helperText={errors.nombre?.message}
                      sx={inputSx}
                    />
                  </Box>

                  <Stack direction={{ xs: "column", md: "row" }} spacing={2.25}>
                    {renderDateField(camposFecha[0])}
                    {renderDateField(camposFecha[1])}
                    {renderDateField(camposFecha[2])}
                  </Stack>

                  <Stack direction={{ xs: "column", md: "row" }} spacing={2.25}>
                    {renderDateField(camposFecha[3])}
                    {renderDateField(camposFecha[4])}
                    {renderDateField(camposFecha[5])}
                  </Stack>

                  <Box sx={{ display: "flex", justifyContent: "flex-end", pt: 1 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isSubmitting}
                      startIcon={
                        isSubmitting ? <CircularProgress size={16} color="inherit" /> : null
                      }
                      sx={{
                        fontFamily: FONT_FAMILY,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "0.9rem",
                        borderRadius: 2,
                        px: 3.5,
                        py: 1.1,
                        bgcolor: "#245CD6",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: "#1d4ed8",
                          boxShadow: "none",
                        },
                      }}
                    >
                      {isSubmitting ? "Guardando..." : "Guardar calendario"}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </Paper>
        )}

        {/* Contenido Tab 2: Rúbrica */}
        {activeTab === 1 && conferenceMeta?.id && (
          <ConferenceRubricEditor
            conferenciaId={conferenceMeta.id}
            conferenciaNombre={conferenceMeta.nombre}
            limitePostulacion={conferenceMeta.limite_postulacion}
          />
        )}

        {/* Pie de página */}
        <Box sx={{ mt: 5, pt: 2.5, borderTop: "1px solid #e2e8f0" }}>
          <Typography variant="caption" sx={{ fontFamily: FONT_FAMILY, color: "#64748b" }}>
            © 2026 nexo · Gestión académica conectada · Centro de ayuda · Privacidad · Contactar soporte
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}