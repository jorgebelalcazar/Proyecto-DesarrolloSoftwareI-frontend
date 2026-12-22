import { useCallback, useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import DashboardConferenceFilter from "./DashboardConferenceFilter";
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchComiteDashboard } from "../services/dashboardService.js";
import { buildExportToolbar } from "../utils/chartConfig.js";

const ESTADO_COLORS = {
  POSTULADO: "#2563eb",
  EN_REVISION: "#d97706",
  APROBADO: "#16a34a",
  CON_AVAL_PRESENTACION: "#0d9488",
  CON_AVAL_PUBLICACION: "#059669",
  RECHAZADO: "#dc2626",
  NO_SELECCIONADO: "#64748b",
  DESHABILITADO: "#94a3b8",
};

function KpiCard({ title, value, subtitle, icon, color, bgcolor, loading }) {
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
          bgcolor,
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

function ChartCard({ title, subtitle, loading, height = 300, children }) {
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
        flexDirection: "column",
      }}
    >
      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#0f172a" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" sx={{ color: "#64748b" }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      <Box sx={{ flex: 1, minHeight: height }}>
        {loading ? (
          <Skeleton variant="rounded" width="100%" height={height} sx={{ borderRadius: 2 }} />
        ) : (
          children
        )}
      </Box>
    </Paper>
  );
}

export default function ComiteDashboard({ conferenciaId = null }) {
  const { activeRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Edición elegida en el filtro (HU-44); null = todas las ediciones.
  const [edicion, setEdicion] = useState(conferenciaId);

  // Contador de recargas: el botón "Actualizar" lo incrementa y el efecto
  // vuelve a consultar.
  const [recarga, setRecarga] = useState(0);

  // Los estados de "cargando" se cambian en el evento (clic o filtro) y no
  // dentro del efecto, como pide la regla set-state-in-effect de React 19.
  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError("");
    setRecarga((valor) => valor + 1);
  }, []);

  const cambiarEdicion = useCallback((valor) => {
    setLoading(true);
    setError("");
    setEdicion(valor);
  }, []);

  // Consulta las métricas al montar, al cambiar la edición o el rol activo,
  // y en cada recarga. Si llega otra consulta, la anterior se cancela.
  useEffect(() => {
    const controller = new AbortController();
    fetchComiteDashboard({ conferenciaId: edicion, activeRole, signal: controller.signal })
      .then(setData)
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.response?.data?.detail ||
            "No se pudieron cargar las métricas del dashboard del Comité Científico."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [edicion, activeRole, recarga]);

  const kpis = data?.kpis || {};
  const avance = useMemo(() => data?.avance_evaluaciones || {}, [data]);

  // 1. Barras: Artículos por línea temática
  const porLinea = useMemo(() => data?.articulos_por_linea || [], [data]);
  const lineasSeries = useMemo(
    () => [
      {
        name: "Artículos",
        data: porLinea.map((item) => Number(item.total) || 0),
      },
    ],
    [porLinea]
  );
  const lineasOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        toolbar: buildExportToolbar("articulos-por-linea-tematica"),
        fontFamily: "inherit",
      },
      colors: ["#2563eb"],
      plotOptions: {
        bar: {
          horizontal: true,
          borderRadius: 6,
          barHeight: "55%",
        },
      },
      dataLabels: { enabled: true },
      xaxis: {
        categories: porLinea.map((item) => item.nombre),
        stepSize: 1,
        labels: {
          style: { colors: "#475569", fontSize: "12px" },
          formatter: (val) => Math.round(val),
        },
      },
      yaxis: {
        labels: { style: { colors: "#334155", fontSize: "12px" }, maxWidth: 190 },
      },
      grid: { borderColor: "#f1f5f9", strokeDashArray: 4 },
      tooltip: {
        y: { formatter: (val) => `${val} artículo(s)` },
      },
    }),
    [porLinea]
  );

  // 2. Dona: Artículos por estado
  const porEstado = useMemo(() => data?.articulos_por_estado || [], [data]);
  const totalEstados = porEstado.reduce((acc, item) => acc + (Number(item.total) || 0), 0);
  const donutSeries = useMemo(
    () => porEstado.map((item) => Number(item.total) || 0),
    [porEstado]
  );
  const donutOptions = useMemo(
    () => ({
      chart: {
        type: "donut",
        toolbar: buildExportToolbar("comite-articulos-por-estado"),
        fontFamily: "inherit",
      },
      labels: porEstado.map((item) => item.etiqueta),
      colors: porEstado.map((item) => ESTADO_COLORS[item.estado] || "#64748b"),
      legend: { position: "bottom", fontSize: "12px" },
      dataLabels: { enabled: true },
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
      stroke: { width: 2 },
      tooltip: {
        y: { formatter: (val) => `${val} artículo(s)` },
      },
    }),
    [porEstado]
  );

  // 3. Barras: Avance de evaluaciones por artículo
  const porArticulo = useMemo(() => avance.por_articulo || [], [avance]);
  const avanceSeries = useMemo(
    () => [
      {
        name: "Artículos",
        data: porArticulo.map((item) => Number(item.total) || 0),
      },
    ],
    [porArticulo]
  );
  const avanceOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        toolbar: buildExportToolbar("avance-evaluaciones-por-articulo"),
        fontFamily: "inherit",
      },
      colors: ["#0d9488"],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "45%",
          borderRadius: 6,
        },
      },
      dataLabels: { enabled: true },
      xaxis: {
        categories: porArticulo.map((item) => item.etiqueta),
        labels: { style: { colors: "#475569", fontSize: "12px" } },
      },
      yaxis: {
        stepSize: 1,
        labels: {
          style: { colors: "#64748b", fontSize: "12px" },
          formatter: (val) => Math.round(val),
        },
      },
      grid: { borderColor: "#f1f5f9", strokeDashArray: 4 },
      tooltip: {
        y: { formatter: (val) => `${val} artículo(s)` },
      },
    }),
    [porArticulo]
  );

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
            Indicadores de arbitraje y evaluación
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            {data?.conferencia
              ? `Mostrando métricas de: ${data.conferencia.nombre}`
              : "Mostrando métricas globales de todas las ediciones."}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: { sm: "auto" } }}>
          <DashboardConferenceFilter value={edicion} onChange={cambiarEdicion} disabled={loading} />
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon fontSize="small" />}
            onClick={() => loadDashboard()}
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

      {error && (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {/* Fila 1: KPIs principales */}
      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Artículos totales"
            value={kpis.articulos_totales}
            subtitle={data?.conferencia ? data.conferencia.nombre : "Todas las ediciones"}
            icon={<ArticleOutlinedIcon />}
            color="#2563eb"
            bgcolor="#eff6ff"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="En revisión"
            value={kpis.en_revision}
            subtitle="Arbitraje en curso"
            icon={<AccessTimeRoundedIcon />}
            color="#d97706"
            bgcolor="#fef3c7"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Aceptados"
            value={kpis.aceptados}
            subtitle={`Tasa: ${kpis.tasa_aceptacion ?? 0}%`}
            icon={<CheckCircleOutlineIcon />}
            color="#15803d"
            bgcolor="#dcfce7"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Rechazados"
            value={kpis.rechazados}
            subtitle={`Tasa: ${kpis.tasa_rechazo ?? 0}%`}
            icon={<CancelOutlinedIcon />}
            color="#b91c1c"
            bgcolor="#fee2e2"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Fila 2: Avales y revisiones */}
      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Con aval agenda"
            value={kpis.con_aval_agenda}
            subtitle="Presentación + publicación"
            icon={<VerifiedOutlinedIcon />}
            color="#0d9488"
            bgcolor="#ccfbf1"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Aval publicación"
            value={kpis.con_aval_publicacion}
            subtitle="Listos para memorias"
            icon={<VerifiedOutlinedIcon />}
            color="#059669"
            bgcolor="#d1fae5"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Revisiones completadas"
            value={kpis.revisiones_completadas}
            subtitle={`${avance.porcentaje_completadas ?? 0}% del total asignado`}
            icon={<AssignmentTurnedInOutlinedIcon />}
            color="#2563eb"
            bgcolor="#eff6ff"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Revisiones pendientes"
            value={kpis.revisiones_pendientes}
            subtitle={`${avance.porcentaje_pendientes ?? 0}% del total asignado`}
            icon={<PendingActionsOutlinedIcon />}
            color="#b45309"
            bgcolor="#fef3c7"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Gráficos ApexCharts */}
      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Artículos por línea temática"
            subtitle="Distribución en las 5 líneas de la conferencia."
            loading={loading}
            height={290}
          >
            <Chart
              options={lineasOptions}
              series={lineasSeries}
              type="bar"
              height={290}
            />
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Artículos por estado"
            subtitle="Estado actual en el flujo de arbitraje y avales."
            loading={loading}
            height={290}
          >
            {totalEstados === 0 ? (
              <Box
                sx={{
                  height: 290,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#64748b",
                }}
              >
                <Typography variant="body2">
                  No hay artículos registrados para mostrar en esta gráfica.
                </Typography>
              </Box>
            ) : (
              <Chart
                options={donutOptions}
                series={donutSeries}
                type="donut"
                height={290}
              />
            )}
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <ChartCard
            title="Avance de evaluaciones por artículo"
            subtitle="Cantidad de artículos en arbitraje según sus evaluaciones completadas."
            loading={loading}
            height={280}
          >
            <Chart
              options={avanceOptions}
              series={avanceSeries}
              type="bar"
              height={280}
            />
          </ChartCard>
        </Grid>
      </Grid>
    </Stack>
  );
}