
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";

import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DownloadIcon from "@mui/icons-material/Download";

import { getPublicationApproval } from "../services/publicationApprovalService";

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) {
    return "Tamaño no disponible";
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  return (
    error?.message ||
    "No fue posible obtener el documento. Inténtalo nuevamente."
  );
}

export default function PublicationDocumentsViewer({
  articleId,
  documents,
  onDocumentsUpdated,
}) {
  const [loadingAction, setLoadingAction] = useState("");
  const [error, setError] = useState("");

  const documentItems = [
    {
      key: "pdf",
      title: "PDF de la versión final",
      file: documents?.pdf,
    },
    {
      key: "copyright",
      title: "Documento de Copyright",
      file: documents?.copyright,
    },
  ];

  const handleDocumentAction = async (documentKey, action) => {
    if (!articleId) {
      setError("No se recibió el identificador del artículo.");
      return;
    }

    const actionKey = `${documentKey}-${action}`;

    setLoadingAction(actionKey);
    setError("");

    let newWindow = null;

    try {
      // Abrir una pestaña inmediatamente para evitar bloqueos del navegador.
      if (action === "open") {
        newWindow = window.open("about:blank", "_blank");

        if (!newWindow) {
          throw new Error(
            "El navegador bloqueó la nueva pestaña. Permite las ventanas emergentes."
          );
        }
      }

      // Consultar nuevamente para obtener URLs firmadas vigentes.
      const freshData = await getPublicationApproval(articleId);
      const freshDocuments = freshData?.documentos;

      onDocumentsUpdated?.(freshDocuments);

      const selectedDocument = freshDocuments?.[documentKey];
      const signedUrl = selectedDocument?.url;

      if (!selectedDocument) {
        throw new Error("Este documento todavía no está disponible.");
      }

      if (!signedUrl) {
        throw new Error(
          "No se pudo generar el enlace temporal del documento."
        );
      }

      if (action === "open") {
        newWindow.location.href = signedUrl;
        return;
      }

      // Descargar el archivo utilizando la URL firmada.
      const response = await fetch(signedUrl);

      if (!response.ok) {
        throw new Error("No se pudo descargar el documento.");
      }

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = selectedDocument.nombre || "documento.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

    setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
        }, 1000);

    } catch (err) {
      if (newWindow && !newWindow.closed) {
        newWindow.close();
      }

      setError(getErrorMessage(err));
    } finally {
      setLoadingAction("");
    }
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Documentos de publicación
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Revisa la versión final del artículo y el documento de Copyright.
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" onClose={() => setError("")}>
              {error}
            </Alert>
          )}

          {!documents ? (
            <Alert severity="warning">
              No hay documentos finales disponibles para este artículo.
            </Alert>
          ) : (
            documentItems.map(({ key, title, file }) => {
              if (!file) {
                return (
                  <Alert severity="warning" key={key}>
                    {title}: documento no disponible.
                  </Alert>
                );
              }

              const opening = loadingAction === `${key}-open`;
              const downloading = loadingAction === `${key}-download`;

              return (
                <Box
                  key={key}
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                    p: 2,
                  }}
                >
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={2}
                    alignItems={{ xs: "stretch", sm: "center" }}
                  >
                    <PictureAsPdfIcon
                      color="error"
                      sx={{ fontSize: 36 }}
                    />

                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography fontWeight={600}>
                        {title}
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {file.nombre}
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        {formatFileSize(file.tamano_bytes)}
                      </Typography>
                    </Box>

                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                    >
                      <Button
                        variant="outlined"
                        startIcon={
                          opening ? (
                            <CircularProgress size={16} />
                          ) : (
                            <OpenInNewIcon />
                          )
                        }
                        disabled={Boolean(loadingAction)}
                        onClick={() =>
                          handleDocumentAction(key, "open")
                        }
                      >
                        Abrir
                      </Button>

                      <Button
                        variant="contained"
                        startIcon={
                          downloading ? (
                            <CircularProgress
                              size={16}
                              color="inherit"
                            />
                          ) : (
                            <DownloadIcon />
                          )
                        }
                        disabled={Boolean(loadingAction)}
                        onClick={() =>
                          handleDocumentAction(key, "download")
                        }
                      >
                        Descargar
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              );
            })
          )}

          <Typography variant="caption" color="text.secondary">
            Los enlaces de acceso son temporales y se solicitan nuevamente
            cada vez que se abre o descarga un documento.
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
