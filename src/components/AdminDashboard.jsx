import { useCallback, useEffect, useState } from "react";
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

export default function AdminDashboard({ conferenciaId = null }) {
  const { activeRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetchAdminDashboard({
          conferenciaId,
          activeRole,
          signal,
        });
        setData(res);
      } catch (err) {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.response?.data?.detail ||
            "No se pudieron cargar las métricas del dashboard de administrador."
        );
      } finally {
        setLoading(false);
      }
    },
    [conferenciaId, activeRole]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const kpis = data?.kpis || {};
  const activosPct =
    kpis.usuarios_totales > 0
      ? Math.round((kpis.usuarios_activos / kpis.usuarios_totales) * 100)
      : 0;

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

        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon fontSize="small" />}
          onClick={() => loadDashboard()}
          disabled={loading}
          sx={{
            ml: { sm: "auto" },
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
    </Stack>
  );
}