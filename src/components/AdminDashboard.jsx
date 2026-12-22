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
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchAdminDashboard } from "../services/dashboardService.js";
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

const MESES_CORTOS = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

function formatMes(ym) {
  if (!ym || typeof ym !== "string") return "";
  const [anio, mes] = ym.split("-");
  const idx = Number(mes) - 1;
  return `${MESES_CORTOS[idx] ?? mes} ${anio?.slice(-2) ?? ""}`.trim();
}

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

export default function AdminDashboard({ conferenciaId = null }) {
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
    fetchAdminDashboard({ conferenciaId: edicion, activeRole, signal: controller.signal })
      .then(setData)
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.response?.data?.detail ||
            "No se pudieron cargar las métricas del dashboard de administrador."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [edicion, activeRole, recarga]);

  const kpis = data?.kpis || {};
  const activosPct =
    kpis.usuarios_totales > 0
      ? Math.round((kpis.usuarios_activos / kpis.usuarios_totales) * 100)
      : 0;

  // 1. Dona: Artículos por estado
  const articulosPorEstado = useMemo(() => data?.articulos_por_estado || [], [data]);
  const totalArticulosEstados = articulosPorEstado.reduce(
    (acc, item) => acc + (Number(item.total) || 0),
    0
  );

  const donutSeries = useMemo(
    () => articulosPorEstado.map((item) => Number(item.total) || 0),
    [articulosPorEstado]
  );

  const donutOptions = useMemo(
    () => ({
      chart: {
        type: "donut",
        toolbar: buildExportToolbar("admin-articulos-por-estado"),
        fontFamily: "inherit",
      },
      labels: articulosPorEstado.map((item) => item.etiqueta),
      colors: articulosPorEstado.map(
        (item) => ESTADO_COLORS[item.estado] || "#64748b"
      ),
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
    [articulosPorEstado]
  );

  // 2. Barras: Usuarios por rol (Total vs Activos)
  const usuariosPorRol = useMemo(() => data?.usuarios_por_rol || [], [data]);

  const rolesSeries = useMemo(
    () => [
      {
        name: "Total",
        data: usuariosPorRol.map((item) => Number(item.total) || 0),
      },
      {
        name: "Activos",
        data: usuariosPorRol.map((item) => Number(item.activos) || 0),
      },
    ],
    [usuariosPorRol]
  );

  const rolesOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        toolbar: buildExportToolbar("usuarios-por-rol"),
        fontFamily: "inherit",
      },
      colors: ["#2563eb", "#16a34a"],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "50%",
          borderRadius: 6,
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: true, width: 2, colors: ["transparent"] },
      xaxis: {
        categories: usuariosPorRol.map((item) => item.etiqueta),
        labels: { style: { colors: "#475569", fontSize: "12px" } },
      },
      yaxis: {
        allowDecimals: false,
        labels: { style: { colors: "#64748b", fontSize: "12px" } },
      },
      grid: { borderColor: "#f1f5f9", strokeDashArray: 4 },
      legend: { position: "bottom", horizontalAlign: "left", fontSize: "12px" },
      tooltip: {
        y: { formatter: (val) => `${val} usuario(s)` },
      },
    }),
    [usuariosPorRol]
  );

  // 3. Barras / Columnas: Actividad mensual (últimos 6 meses)
  const actividadMensual = useMemo(() => data?.actividad_mensual || [], [data]);

  const actividadSeries = useMemo(
    () => [
      {
        name: "Usuarios registrados",
        data: actividadMensual.map((item) => Number(item.usuarios_registrados) || 0),
      },
      {
        name: "Artículos postulados",
        data: actividadMensual.map((item) => Number(item.articulos_postulados) || 0),
      },
    ],
    [actividadMensual]
  );

  const actividadOptions = useMemo(
    () => ({
      chart: {
        type: "bar",
        toolbar: buildExportToolbar("actividad-mensual"),
        fontFamily: "inherit",
      },
      colors: ["#7c3aed", "#d97706"],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "45%",
          borderRadius: 6,
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: true, width: 2, colors: ["transparent"] },
      xaxis: {
        categories: actividadMensual.map((item) => formatMes(item.mes)),
        labels: { style: { colors: "#475569", fontSize: "12px" } },
      },
      yaxis: {
        allowDecimals: false,
        labels: { style: { colors: "#64748b", fontSize: "12px" } },
      },
      grid: { borderColor: "#f1f5f9", strokeDashArray: 4 },
      legend: { position: "bottom", horizontalAlign: "left", fontSize: "12px" },
      tooltip: {
        y: { formatter: (val) => `${val} registro(s)` },
      },
    }),
    [actividadMensual]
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
            Resumen general de la plataforma
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            {data?.conferencia
              ? `Mostrando artículos de: ${data.conferencia.nombre}`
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

      {/* Tarjetas KPI */}
      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Usuarios totales"
            value={kpis.usuarios_totales}
            subtitle={`${kpis.usuarios_inactivos ?? 0} inactivos`}
            icon={<PeopleOutlineIcon />}
            color="#2563eb"
            bgcolor="#eff6ff"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Usuarios activos"
            value={kpis.usuarios_activos}
            subtitle={`${activosPct}% del total`}
            icon={<CheckCircleOutlineIcon />}
            color="#15803d"
            bgcolor="#dcfce7"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Conferencias"
            value={kpis.conferencias}
            subtitle="Ediciones registradas"
            icon={<EventOutlinedIcon />}
            color="#7c3aed"
            bgcolor="#f5f3ff"
            loading={loading}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Artículos"
            value={kpis.articulos}
            subtitle={data?.conferencia ? data.conferencia.nombre : "Todas las ediciones"}
            icon={<ArticleOutlinedIcon />}
            color="#d97706"
            bgcolor="#fef3c7"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Gráficos ApexCharts */}
      <Grid container spacing={2} sx={{ width: "100%" }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Usuarios por rol"
            subtitle="Un usuario con varios roles cuenta en cada uno."
            loading={loading}
            height={290}
          >
            <Chart
              options={rolesOptions}
              series={rolesSeries}
              type="bar"
              height={290}
            />
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <ChartCard
            title="Artículos por estado"
            subtitle="Distribución actual según el flujo editorial."
            loading={loading}
            height={290}
          >
            {totalArticulosEstados === 0 ? (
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
            title="Actividad mensual"
            subtitle="Usuarios registrados y artículos postulados en los últimos 6 meses."
            loading={loading}
            height={280}
          >
            <Chart
              options={actividadOptions}
              series={actividadSeries}
              type="bar"
              height={280}
            />
          </ChartCard>
        </Grid>
      </Grid>
    </Stack>
  );
}