import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/es";
import Chart from "react-apexcharts";
import {
  Alert, Box, Grid, Paper, Skeleton, Stack, Typography,
} from "@mui/material";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CoPresentOutlinedIcon from "@mui/icons-material/CoPresentOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { fetchAuthorArticles, fetchAuthorDeadlines } from "../services/authorDashboardService";

dayjs.extend(utc);
dayjs.extend(timezone);

const COLOMBIA = "America/Bogota";
const STATUSES = [
  { key: "POSTULADO", label: "Postulado", color: "#2563eb" },
  { key: "EN_REVISION", label: "En revisión", color: "#d97706" },
  { key: "APROBADO", label: "Aprobado", color: "#16a34a" },
  { key: "CON_AVAL_PRESENTACION", label: "Aval de presentación", color: "#0d9488" },
  { key: "CON_AVAL_PUBLICACION", label: "Aval de publicación", color: "#059669" },
  { key: "RECHAZADO", label: "Rechazado", color: "#dc2626" },
  { key: "NO_SELECCIONADO", label: "No seleccionado", color: "#64748b" },
  { key: "DESHABILITADO", label: "Deshabilitado", color: "#94a3b8" },
  { key: "OTRO", label: "Otro", color: "#a855f7" },
];
const DEADLINES = [
  { field: "limite_postulacion", label: "Postulación de artículos" },
  { field: "limite_correccion", label: "Entrega de correcciones" },
  { field: "limite_version_final", label: "Entrega de versión final" },
];

function colombiaDate(value) {
  if (!value) return null;
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = hasOffset ? dayjs(value).tz(COLOMBIA) : dayjs.tz(value, COLOMBIA);
  return date.isValid() ? date : null;
}

function countdown(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return days + " d · " + hours + " h · " + minutes + " min · " + remaining + " s";
}

function DeadlineBanner({ config, loading }) {
  const [now, setNow] = useState(() => dayjs());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const next = DEADLINES.map(({ field, label }) => ({ label, date: colombiaDate(config?.[field]) }))
    .filter(({ date }) => date && date.valueOf() > now.valueOf())
    .sort((a, b) => a.date.valueOf() - b.date.valueOf())[0];

  if (loading) return <Skeleton variant="rounded" height={92} sx={{ borderRadius: 3 }} />;
  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, bgcolor: "#eff6ff", border: "1px solid #bfdbfe" }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5}>
        <Box>
          <Typography variant="overline" sx={{ color: "#1d4ed8", fontWeight: 700 }}>Próxima fecha límite</Typography>
          <Typography variant="subtitle1" fontWeight={700} color="#1e3a8a">{next?.label || "Sin entregas próximas"}</Typography>
          <Typography variant="body2" color="text.secondary">
            {next ? next.date.locale("es").format("D [de] MMMM [de] YYYY, h:mm a") + " · Hora Colombia" : "No hay plazos futuros disponibles para la convocatoria vigente."}
          </Typography>
        </Box>
        {next && (
          <Typography variant="h6" sx={{ color: "#1d4ed8", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
            {countdown(Math.ceil((next.date.valueOf() - now.valueOf()) / 1000))}
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}

function KpiCard({ title, value, icon, color, background, loading }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, height: "100%", borderRadius: 3, border: "1px solid #e2e8f0" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Typography variant="body2" color="text.secondary" fontWeight={600}>{title}</Typography>
        <Box sx={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 2, bgcolor: background, color }}>{icon}</Box>
      </Stack>
      {loading ? <Skeleton width={60} height={44} /> : <Typography variant="h4" fontWeight={800} color="#0f172a" sx={{ mt: 1 }}>{value}</Typography>}
    </Paper>
  );
}

export default function AuthorDashboard() {
  const [articles, setArticles] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deadlineError, setDeadlineError] = useState(false);
  const [deadlineLoading, setDeadlineLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchAuthorArticles({ signal: controller.signal })
      .then(setArticles)
      .catch(() => { if (!controller.signal.aborted) setError("No se pudieron cargar tus métricas personales."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    fetchAuthorDeadlines({ signal: controller.signal })
      .then(setConfig)
      .catch(() => { if (!controller.signal.aborted) setDeadlineError(true); })
      .finally(() => { if (!controller.signal.aborted) setDeadlineLoading(false); });
    return () => controller.abort();
  }, []);

  const distribution = useMemo(() => {
    const counts = Object.fromEntries(STATUSES.map(({ key }) => [key, 0]));
    articles.forEach((article) => {
      const status = String(article.estado || "").toUpperCase();
      counts[Object.hasOwn(counts, status) ? status : "OTRO"] += 1;
    });
    return counts;
  }, [articles]);
  const chartStatuses = STATUSES.filter(({ key }) => distribution[key] > 0);
  const chartOptions = {
    chart: { type: "donut", toolbar: { show: false } },
    labels: chartStatuses.map(({ label }) => label),
    colors: chartStatuses.map(({ color }) => color),
    legend: { position: "bottom" },
    dataLabels: { enabled: true },
    tooltip: { y: { formatter: (value) => value + (value === 1 ? " artículo" : " artículos") } },
    plotOptions: { pie: { donut: { labels: { show: true, total: { show: true, label: "Total" } } } } },
    responsive: [{ breakpoint: 600, options: { legend: { position: "bottom", fontSize: "11px" } } }],
  };

  const cards = [
    { title: "Total de artículos", value: articles.length, icon: <ArticleOutlinedIcon />, color: "#2563eb", background: "#eff6ff" },
    { title: "En revisión", value: distribution.EN_REVISION, icon: <AccessTimeRoundedIcon />, color: "#b45309", background: "#fef3c7" },
    { title: "Aval de presentación", value: distribution.CON_AVAL_PRESENTACION, icon: <CoPresentOutlinedIcon />, color: "#0f766e", background: "#ccfbf1" },
    { title: "Aval de publicación", value: distribution.CON_AVAL_PUBLICACION, icon: <VerifiedOutlinedIcon />, color: "#15803d", background: "#dcfce7" },
  ];

  return (
    <Stack spacing={2.5}>
      {deadlineError ? <Alert severity="warning">No se pudieron consultar las fechas de la convocatoria.</Alert> : <DeadlineBanner config={config} loading={deadlineLoading} />}
      {error ? <Alert severity="error">{error}</Alert> : (
        <>
          <Grid container spacing={2}>
            {cards.map((card) => <Grid key={card.title} size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard {...card} loading={loading} /></Grid>)}
          </Grid>
          <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid #e2e8f0", minWidth: 0 }}>
            <Typography variant="h6" fontWeight={700} color="#0f172a">Distribución de mis artículos</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Proporción de tus propuestas según su estado actual.</Typography>
            {loading ? <Skeleton variant="rounded" height={280} /> : articles.length === 0 ? (
              <Alert severity="info">Aún no tienes artículos para mostrar en la gráfica.</Alert>
            ) : (
              <Box sx={{ minWidth: 0 }}>
                <Chart type="donut" height={300} options={chartOptions} series={chartStatuses.map(({ key }) => distribution[key])} />
              </Box>
            )}
          </Paper>
        </>
      )}
    </Stack>
  );
}

