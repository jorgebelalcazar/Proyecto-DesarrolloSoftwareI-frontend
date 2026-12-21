import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/es";
import Chart from "react-apexcharts";
import { Alert, Box, Button, Chip, Grid, Paper, Skeleton, Stack, Typography } from "@mui/material";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CoPresentOutlinedIcon from "@mui/icons-material/CoPresentOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { fetchAuthorDashboard } from "../services/authorDashboardService";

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

function countdown(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days + " d · " + hours + " h · " + minutes + " min · " + (seconds % 60) + " s";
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

  if (loading && !deadline) return <Skeleton variant="rounded" height={92} sx={{ borderRadius: 3 }} />;
  const seconds = deadlineTime ? Math.max(0, Math.ceil((deadlineTime - now.valueOf()) / 1000)) : 0;
  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, bgcolor: "#eff6ff", border: "1px solid #bfdbfe" }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5}>
        <Box>
          <Typography variant="overline" sx={{ color: "#1d4ed8", fontWeight: 700 }}>Próxima fecha límite</Typography>
          <Typography variant="subtitle1" fontWeight={700} color="#1e3a8a">{deadline?.etiqueta || "Sin entregas próximas"}</Typography>
          <Typography variant="body2" color="text.secondary">
            {date?.isValid() ? date.locale("es").format("D [de] MMMM [de] YYYY, h:mm a") + " · Hora Colombia" : "No hay plazos futuros disponibles."}
            {deadline?.conferencia?.nombre && " · " + deadline.conferencia.nombre}
          </Typography>
        </Box>
        {date?.isValid() && (
          <Typography variant="h6" sx={{ color: "#1d4ed8", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
            {countdown(seconds)}
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}

function KpiCard({ title, value, icon, color, background, loading, subtitle }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, height: "100%", borderRadius: 3, border: "1px solid #e2e8f0" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>{title}</Typography>
        <Box sx={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 2, bgcolor: background, color }}>{icon}</Box>
      </Stack>
      {loading ? <Skeleton width={60} height={44} /> : <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ mt: 1 }}>{value}</Typography>}
      {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
    </Paper>
  );
}

export default function AuthorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    setRefresh((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAuthorDashboard({ signal: controller.signal })
      .then(setData)
      .catch(() => { if (!controller.signal.aborted) setError("No se pudieron cargar tus métricas personales."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh]);

  const statuses = useMemo(() => (data?.articulos_por_estado || []).filter((item) => item.total > 0), [data]);
  const chartOptions = useMemo(() => ({
    chart: { type: "donut", toolbar: { show: false } },
    labels: statuses.map((item) => item.etiqueta),
    colors: statuses.map((item) => STATUS_COLORS[item.estado] || "#a855f7"),
    legend: { position: "bottom" },
    dataLabels: { enabled: true },
    tooltip: { y: { formatter: (value) => value + (value === 1 ? " artículo" : " artículos") } },
    plotOptions: { pie: { donut: { labels: { show: true, total: { show: true, label: "Total" } } } } },
    responsive: [{ breakpoint: 600, options: { legend: { position: "bottom", fontSize: "11px" } } }],
  }), [statuses]);
  const kpis = data?.kpis || {};
  const cards = [
    { title: "Total de artículos", value: kpis.articulos_totales, icon: <ArticleOutlinedIcon />, color: "#2563eb", background: "#eff6ff" },
    { title: "En evaluación", value: kpis.en_evaluacion, icon: <AccessTimeRoundedIcon />, color: "#b45309", background: "#fef3c7", subtitle: "Postulados y en revisión" },
    { title: "Aval de presentación", value: kpis.con_aval_presentacion, icon: <CoPresentOutlinedIcon />, color: "#0f766e", background: "#ccfbf1", subtitle: "Incluye aval de publicación" },
    { title: "Aval de publicación", value: kpis.con_aval_publicacion, icon: <VerifiedOutlinedIcon />, color: "#15803d", background: "#dcfce7" },
  ];

  if (error) return <Alert severity="error" action={<Button color="inherit" onClick={reload}>Reintentar</Button>}>{error}</Alert>;
  return (
    <Stack spacing={2.5}>
      <DeadlineBanner deadline={data?.proxima_fecha_limite} loading={loading && !data} onExpired={reload} />
      <Grid container spacing={2}>
        {cards.map((card) => <Grid key={card.title} size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard {...card} loading={loading && !data} /></Grid>)}
      </Grid>
      {data?.avales && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip variant="outlined" label={"Esperando aval: " + data.avales.esperando_aval} />
          <Chip variant="outlined" label={"No seleccionados: " + data.avales.no_seleccionados} />
        </Stack>
      )}
      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid #e2e8f0", minWidth: 0 }}>
        <Typography variant="h6" fontWeight={700} color="#0f172a">Distribución de mis artículos</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Proporción de tus propuestas según su estado actual.</Typography>
        {loading && !data ? <Skeleton variant="rounded" height={280} /> : statuses.length === 0 ? (
          <Alert severity="info">Aún no tienes artículos para mostrar en la gráfica.</Alert>
        ) : (
          <Box sx={{ minWidth: 0 }}>
            <Chart type="donut" height={300} options={chartOptions} series={statuses.map((item) => item.total)} />
          </Box>
        )}
      </Paper>
    </Stack>
  );
}


