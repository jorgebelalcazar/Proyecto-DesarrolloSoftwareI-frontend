import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button, Card, CardContent, CircularProgress, Container, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GavelIcon from "@mui/icons-material/Gavel";
import { getArticleDetail } from "../services/articleService";
import VerdictFeedback from "./VerdictFeedback";

export default function ArbitrationConsolidation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getArticleDetail(id)
      .then((data) => { if (active) setArticle(data); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.detail || "No se pudo cargar el consolidado de arbitraje."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
      <Card elevation={1} sx={{ border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          {loading ? <Stack alignItems="center" spacing={2} sx={{ py: 7 }}><CircularProgress size={34} /><Typography color="text.secondary">Cargando consolidado de arbitraje...</Typography></Stack> : error ? <Alert severity="error">{error}</Alert> : <Stack spacing={3}>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ alignSelf: "flex-start", textTransform: "none" }}>Volver</Button>
            <Box><Typography variant="overline" sx={{ color: "#2859d8", fontWeight: 700 }}>Comité científico</Typography><Stack direction="row" spacing={1} alignItems="center"><GavelIcon color="primary" /><Typography variant="h5" fontWeight={700}>Consolidado de arbitraje</Typography></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{article?.titulo || "Artículo"}</Typography></Box>
            {article?.retroalimentacion ? <VerdictFeedback feedback={article.retroalimentacion} title="Las tres evaluaciones del arbitraje" /> : <Alert severity="info">El consolidado estará disponible cuando los tres jurados hayan entregado su evaluación y se haya emitido el dictamen automático.</Alert>}
          </Stack>}
        </CardContent>
      </Card>
    </Container>
  );
}
