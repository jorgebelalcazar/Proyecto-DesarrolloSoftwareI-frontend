import { Chip, Stack, Tooltip, Typography } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BlockIcon from "@mui/icons-material/Block";

const STATUS_CONFIG = {
  BORRADOR: { label: "Borrador", color: "default" },
  POSTULADO: { label: "Postulado", color: "info" },
  EN_REVISION: { label: "En revisión", color: "warning" },
  ACEPTADO: { label: "Aceptado", color: "success" },
  ACEPTADO_CON_CORRECCIONES: { label: "Aceptado con correcciones", color: "warning" },
  CORREGIDO_ENTREGADO: { label: "Corregido entregado", color: "info" },
  SELECCIONADO: { label: "Seleccionado para presentación", color: "success" },
  RECHAZADO: { label: "Rechazado", color: "error" },
  NO_SELECCIONADO: { label: "No seleccionado", color: "error" },
};

function resolveNoSeleccionMotivo(article) {
  // Soporta los distintos nombres de campo que pueda enviar el serializador de Django
  const rawReason =
    article?.motivo_no_seleccion ||
    article?.causa_no_seleccion ||
    article?.detalle_estado ||
    article?.motivo_estado ||
    "";

  const normalized = String(rawReason).trim().toUpperCase();

  if (normalized === "PLAZO_VENCIDO" || normalized.includes("PLAZO")) {
    return "Plazo de entrega de versión corregida vencido.";
  }
  if (normalized === "AVALES_INSUFICIENTES" || normalized.includes("AVAL")) {
    return "No alcanzó la mayoría de avales de presentación requeridos por el jurado (mínimo 2 de 3).";
  }

  // Si el backend envía una descripción textual directa, se muestra tal cual
  if (rawReason && String(rawReason).trim().length > 0) {
    return String(rawReason).trim();
  }

  return "El artículo no cumplió los criterios de selección final (plazo de corrección o avales del jurado).";
}

export default function ArticleStatusBadge({ article }) {
  const code = String(article?.estado || "").toUpperCase();
  const config = STATUS_CONFIG[code] || {
    label: article?.estado_nombre || article?.estado || "Sin estado",
    color: "default",
  };

  if (code !== "NO_SELECCIONADO") {
    return (
      <Chip
        label={article?.estado_nombre || config.label}
        color={config.color}
        size="small"
        variant={code === "BORRADOR" ? "outlined" : "filled"}
      />
    );
  }

  const motivo = resolveNoSeleccionMotivo(article);

  return (
    <Tooltip
      arrow
      placement="top"
      title={
        <Stack spacing={0.5} sx={{ p: 0.5, maxWidth: 280 }}>
          <Typography variant="caption" fontWeight={700}>
            Causa de no selección
          </Typography>
          <Typography variant="caption">{motivo}</Typography>
        </Stack>
      }
    >
      <Chip
        icon={<BlockIcon fontSize="small" />}
        deleteIcon={<InfoOutlinedIcon fontSize="small" />}
        onDelete={() => {}} // Habilita el icono informativo clicable/enfocable dentro del Chip
        label={article?.estado_nombre || config.label}
        color="error"
        variant="outlined"
        size="small"
        sx={{
          fontWeight: 600,
          bgcolor: "#fef2f2",
          "& .MuiChip-deleteIcon": {
            color: "error.main",
            pointerEvents: "none",
          },
        }}
      />
    </Tooltip>
  );
}