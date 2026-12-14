
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  getPublicationApproval,
} from "../services/publicationApprovalService";

import PublicationDocumentsViewer from "./PublicationDocumentsViewer";
import PublicationApprovalForm from "./PublicationApprovalForm";
import { useParams } from "react-router-dom";

export default function PublicationApprovalPage() {
  const { articleId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadPublicationApproval() {
      setLoading(true);
      setError("");

      try {
        const response = await getPublicationApproval(articleId);

        if (active) {
          setData(response);
        }
      } catch (err) {
        if (active) {
          const message =
            err?.response?.data?.detail ||
            "No fue posible cargar la información del aval de publicación.";

          setError(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (articleId) {
      loadPublicationApproval();
    }

    return () => {
      active = false;
    };
  }, [articleId, refreshKey]);

  const handleDocumentsUpdated = (documents) => {
    setData((previous) => ({
      ...previous,
      documentos: documents,
    }));
  };

  const handleSubmitted = () => {
    setRefreshKey((previous) => previous + 1);
  };

if (!articleId) {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Alert severity="error">
        No se recibió el identificador del artículo.
      </Alert>
    </Container>
  );
}

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress />
          <Typography color="text.secondary">
            Cargando información de publicación...
          </Typography>
        </Stack>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" action={
          <Button
            color="inherit"
            size="small"
            onClick={() => setRefreshKey((previous) => previous + 1)}
          >
            Reintentar
          </Button>
        }>
          {error}
        </Alert>
      </Container>
    );
  }

  const article = data?.articulo;
  const documents = data?.documentos;
  const myApproval = data?.mi_aval;
  const count = data?.conteo;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Aval de publicación
          </Typography>

          <Typography color="text.secondary">
            Revisión de los documentos finales y registro de la decisión del jurado.
          </Typography>
        </Box>

        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1}>
            <Typography variant="h6">
              {article?.titulo || "Artículo"}
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Estado: {article?.estado || "No disponible"}
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Artículo ID: {article?.id ?? articleId}
            </Typography>
          </Stack>
        </Paper>

        <PublicationDocumentsViewer
          articleId={articleId}
          documents={documents}
          onDocumentsUpdated={handleDocumentsUpdated}
        />

        {count && (
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Resultado de los avales
            </Typography>

            <Stack direction="row" spacing={3} flexWrap="wrap">
              <Typography>
                <strong>Otorgados:</strong> {count.otorgados ?? 0}
              </Typography>

              <Typography>
                <strong>Denegados:</strong> {count.denegados ?? 0}
              </Typography>

              <Typography>
                <strong>Registrados:</strong> {count.registrados ?? 0}
              </Typography>

              <Typography>
                <strong>Jurados:</strong> {count.jurados ?? 0}
              </Typography>

              <Typography>
                <strong>Mayoría requerida:</strong>{" "}
                {count.mayoria_requerida ?? 0}
              </Typography>
            </Stack>
          </Paper>
        )}

        <Divider />

        {myApproval ? (
          <Alert severity="info">
            Ya registraste tu aval para este artículo. No puedes registrar una segunda decisión.
          </Alert>
        ) : (
          <PublicationApprovalForm
            articleId={articleId}
            onSubmitted={handleSubmitted}
          />
        )}
      </Stack>
    </Container>
  );
}
