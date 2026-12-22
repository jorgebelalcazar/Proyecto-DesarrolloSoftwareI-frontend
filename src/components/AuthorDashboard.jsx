import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/es";
import Chart from "react-apexcharts";
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CoPresentOutlinedIcon from "@mui/icons-material/CoPresentOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { fetchAuthorDashboard } from "../services/authorDashboardService";
import DashboardConferenceFilter from "./DashboardConferenceFilter";
import { buildExportToolbar } from "../utils/chartConfig.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const COLOMBIA = "America/Bogota";
const STATUS_COLORS = {
  POSTULADO: "#2563eb",
  EN_REVISION: "#d97706",
  APROBADO: "#16a34a",
  CON_AVAL_PRESENTACION: "#0d9488",
  CON_AVAL_PUBLICACION: "#059669",
  RECHAZADO: "#dc2626",
  NO_SELECCIONADO: "#64748b",
  DESHABILITADO: "#94a3b8",
};

function getCountdownParts(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [
    { label: "Días", value: String(days).padStart(2, "0") },
    { label: "Horas", value: String(hours).padStart(2, "0") },
    { label: "Min", value: String(minutes).padStart(2, "0") },
    { label: "Seg", value: String(secs).padStart(2, "0") },
  ];
}

function DeadlineBanner({ deadline, loading, onExpired }) {
  const [now, setNow] = useState(() => dayjs());
  const refreshedDeadline = useRef(null);
  const date = deadline?.fecha_limite ? dayjs(deadline.fecha_limite).tz(COLOMBIA) : null;
  const deadlineTime = date?.isValid() ? date.valueOf() : null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (deadlineTime && now.valueOf() > deadlineTime && refreshedDeadline.current !== deadlineTime) {
      refreshedDeadline.current = deadlineTime;
      onExpired();
    }
  }, [deadlineTime, now, onExpired]);

  if (loading && !deadline) {
    return <Skeleton variant="rounded" height={104} sx={{ borderRadius: 3 }} />;
  }

  const seconds = deadlineTime ? Math.max(0, Math.ceil((deadlineTime - now.valueOf()) / 1000)) : 0;
  const parts = getCountdownParts(seconds);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        bgcolor: "#f8fafc",
        border: "1px solid #bfdbfe",
        backgroundImage: "linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)",
        width: "100%",
      }}
    >
      <Box
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.75, minWidth: 0, flex: 1 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              bgcolor: "#dbeafe",
              color: "#1d4ed8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              mt: 0.25,
            }}
          >
            <EventOutlinedIcon />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              sx={{
                color: "#1d4ed8",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                display: "block",
              }}
            >
              Próxima fecha límite
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#0f172a", lineHeight: 1.3 }}>
              {deadline?.etiqueta || "Sin entregas próximas"}
            </Typography>
            <Typography variant="body2" sx={{ color: "#475569", mt: 0.25 }}>
              {date?.isValid()
                ? `${date.locale("es").format("D [de] MMMM [de] YYYY, h:mm a")} · Hora Colombia`
                : "No hay plazos futuros disponibles."}
              {deadline?.conferencia?.nombre ? ` · ${deadline.conferencia.nombre}` : ""}
            </Typography>
          </Box>
        </Box>

        {date?.isValid() && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexShrink: 0,
              ml: { md: "auto" },
            }}
          >
            {parts.map((part) => (
              <Box
                key={part.label}
                sx={{
                  minWidth: { xs: 54, sm: 62 },
                  px: 1.25,
                  py: 1,
                  borderRadius: 2.5,
                  bgcolor: "#ffffff",
                  border: "1px solid #dbeafe",
                  textAlign: "center",
                }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    color: "#1d4ed8",
                    fontWeight: 800,
                    lineHeight: 1.1,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {part.value}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    color: "#64748b",
                    fontWeight: 600,
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.03em",
                  }}
                >
                  {part.label}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Paper>
  );
}

function KpiCard({ title, value, icon, color, background, loading, subtitle }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        bgcolor: "#ffffff",
        height: "100%",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 1.5,
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 600,
            color: "#64748b",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            display: "block",
          }}
        >
          {title}
        </Typography>

        {loading ? (
          <Skeleton variant="text" width="55%" height={40} sx={{ mt: 0.5 }} />
        ) : (
          <Typography
            variant="h4"
            sx={{ fontWeight: 800, color: "#0f172a", mt: 0.5, lineHeight: 1.15 }}
          >
            {value ?? 0}
          </Typography>
        )}

        {subtitle && (
          <Typography variant="caption" sx={{ color: "#64748b", display: "block", mt: 0.75 }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 2.5,
          bgcolor: background,
          color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
    </Paper>
  );
}

export default function AuthorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  // Edición elegida en el filtro (HU-44); null = todas las ediciones.
  const [edicion, setEdicion] = useState(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    setRefresh((value) => value + 1);
  }, []);

  const cambiarEdicion = useCallback((valor) => {
    setLoading(true);
    setError("");
    setEdicion(valor);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAuthorDashboard({ conferenciaId: edicion, signal: controller.signal })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("No se pudieron cargar tus métricas personales.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh, edicion]);

  const statuses = useMemo(
    () => (data?.articulos_por_estado || []).filter((item) => item.total > 0),
    [data]
  );

  const totalStatuses = useMemo(
    () => statuses.reduce((acc, item) => acc + (Number(item.total) || 0), 0),
    [statuses]
  );

  const chartOptions = useMemo(
    () => ({
      chart: {
        type: "donut",
        toolbar: buildExportToolbar("autor-distribucion-articulos"),
        fontFamily: "inherit",
      },
      labels: statuses.map((item) => item.etiqueta),
      colors: statuses.map((item) => STATUS_COLORS[item.estado] || "#64748b"),
      legend: { position: "bottom", fontSize: "12px" },
      dataLabels: { enabled: true },
      stroke: { width: 2 },
      tooltip: {
        y: { formatter: (value) => value + (value === 1 ? " artículo" : " artículos") },
      },
      plotOptions: {
        pie: {
          donut: {
            size: "62%",
            labels: {
              show: true,
              total: {
                show: true,
                label: "Total",
                fontSize: "13px",
                fontWeight: 600,
                color: "#64748b",
              },
            },
          },
        },
      },
      responsive: [
        { breakpoint: 600, options: { legend: { position: "bottom", fontSize: "11px" } } },
      ],
    }),
    [statuses]
  );

  const kpis = data?.kpis || {};
  const cards = [
    {
      title: "Total de artículos",
      value: kpis.articulos_totales,
      icon: <ArticleOutlinedIcon />,
      color: "#2563eb",
      background: "#eff6ff",
    },
    {
      title: "En evaluación",
      value: kpis.en_evaluacion,
      icon: <AccessTimeRoundedIcon />,
      color: "#b45309",
      background: "#fef3c7",
      subtitle: "Postulados y en revisión",
    },
    {
      title: "Aval de presentación",
      value: kpis.con_aval_presentacion,
      icon: <CoPresentOutlinedIcon />,
      color: "#0f766e",
      background: "#ccfbf1",
      subtitle: "Incluye aval de publicación",
    },
    {
      title: "Aval de publicación",
      value: kpis.con_aval_publicacion,
      icon: <VerifiedOutlinedIcon />,
      color: "#15803d",
      background: "#dcfce7",
    },
  ];

  if (error) {
    return (
      <Alert severity="error" sx={{ borderRadius: 2 }} action={<Button color="inherit" onClick={reload}>Reintentar</Button>}>
        {error}
      </Alert>
    );
  }

  return (
    <Stack spacing={2.5} sx={{ width: "100%" }}>
      <Box
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 1.5,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: "#0f172a" }}>
            Resumen de tus postulaciones
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            {data?.conferencia
              ? `Mostrando tus artículos de: ${data.conferencia.nombre}`
              : "Estado actual de tus artículos y próximos plazos de la conferencia."}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: { sm: "auto" } }}>
          <DashboardConferenceFilter value={edicion} onChange={cambiarEdicion} disabled={loading} />
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon fontSize="small" />}
            onClick={reload}
            disabled={loading}
            sx={{
              height: 36,
              borderRadius: 2,
              borderColor: "#e2e8f0",
              color: "#334155",
              fontWeight: 600,
              textTransform: "none",
              whiteSpace: "nowrap",
              "&:hover": { borderColor: "#cbd5e1", bgcolor: "#f8fafc" },
            }}
          >
            Actualizar
          </Button>
        </Stack>
      </Box>

      <DeadlineBanner
        deadline={data?.proxima_fecha_limite}
        loading={loading && !data}
        onExpired={reload}
      />

      <Grid container spacing={2} sx={{ width: "100%" }}>
        {cards.map((card) => (
          <Grid key={card.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard {...card} loading={loading && !data} />
          </Grid>
        ))}
      </Grid>

      {data?.avales && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Chip
            size="small"
            variant="outlined"
            sx={{ borderColor: "#cbd5e1", color: "#334155", fontWeight: 600, bgcolor: "#ffffff" }}
            label={`Esperando aval: ${data.avales.esperando_aval}`}
          />
          <Chip
            size="small"
            variant="outlined"
            sx={{ borderColor: "#cbd5e1", color: "#334155", fontWeight: 600, bgcolor: "#ffffff" }}
            label={`No seleccionados: ${data.avales.no_seleccionados}`}
          />
        </Box>
      )}

      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#ffffff",
              height: "100%",
              minWidth: 0,
            }}
          >
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#0f172a" }}>
                Distribución de mis artículos
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748b" }}>
                Proporción de tus propuestas según su estado actual.
              </Typography>
            </Box>

            {loading && !data ? (
              <Skeleton variant="rounded" height={280} sx={{ borderRadius: 2 }} />
            ) : statuses.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                Aún no tienes artículos para mostrar en la gráfica.
              </Alert>
            ) : (
              <Box sx={{ minWidth: 0 }}>
                <Chart
                  type="donut"
                  height={280}
                  options={chartOptions}
                  series={statuses.map((item) => item.total)}
                />
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#ffffff",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#0f172a" }}>
                Detalle por estado
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748b" }}>
                Desglose rápido de tus {totalStatuses} propuesta(s).
              </Typography>
            </Box>

            {loading && !data ? (
              <Skeleton variant="rounded" height={220} sx={{ borderRadius: 2 }} />
            ) : statuses.length === 0 ? (
              <Box
                sx={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#64748b",
                }}
              >
                <Typography variant="body2">
                  No hay estados para mostrar todavía.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={2.5} sx={{ mt: 0.5, width: "100%" }}>
                {statuses.map((item) => {
                  const pct =
                    totalStatuses > 0
                      ? Math.round((Number(item.total) / totalStatuses) * 100)
                      : 0;
                  const color = STATUS_COLORS[item.estado] || "#64748b";

                  return (
                    <Box key={item.estado} sx={{ width: "100%" }}>
                      <Box
                        sx={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 1,
                          mb: 0.75,
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              bgcolor: color,
                              flexShrink: 0,
                            }}
                          />
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: 600, color: "#334155" }}
                          >
                            {item.etiqueta}
                          </Typography>
                        </Box>

                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 700,
                            color: "#0f172a",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                          }}
                        >
                          {item.total}{" "}
                          <Typography
                            component="span"
                            variant="caption"
                            sx={{ color: "#64748b", fontWeight: 500 }}
                          >
                            ({pct}%)
                          </Typography>
                        </Typography>
                      </Box>

                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 8,
                          borderRadius: 99,
                          bgcolor: "#f1f5f9",
                          "& .MuiLinearProgress-bar": {
                            borderRadius: 99,
                            bgcolor: color,
                          },
                        }}
                      />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}