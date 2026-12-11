# HU-32.2a y HU-32.2b — carga de documentos finales

## Implementación

- **HU-32.2a:** `FinalPublicationDocumentsForm` presenta los campos del PDF final y la cesión de copyright, con selección/cambio/quitar, nombre, tamaño y errores en español. React Hook Form y Zod comprueban obligatoriedad, archivo no vacío, extensión, MIME cuando está informado, firma `%PDF-` y máximo de 10 MiB por archivo.
- **HU-32.2b:** el formulario envía ambos archivos en una solicitud Axios y presenta el porcentaje reportado por `onUploadProgress`. El botón se bloquea mientras falte un archivo, exista un error, la acción esté bloqueada por el backend o haya una carga en curso. Se informa éxito, errores y se permite reintentar.
- La ficha del artículo muestra la carga junto al historial y respeta `acciones.puede_subir_version_final` y `acciones.motivo_sin_version_final` devueltos por el backend.

## Contrato verificado en HU-32 backend

- **Método y ruta:** `POST /api/articulos/{id}/version-final/`.
- **Content-Type:** `multipart/form-data`.
- **Campos:** `pdf_final` y `pdf_copyright`, ambos requeridos.
- **Encabezados:** `Authorization: Bearer <token>` y `X-Rol-Activo: AUTOR`, aplicados por el `apiClient` compartido.
- **Reglas:** PDF con extensión `.pdf`, MIME `application/pdf`, firma `%PDF` y máximo 10 MiB; artículo en `CON_AVAL_PRESENTACION`, autor responsable, plazo vigente y sin aval de publicación registrado.
- **Éxito:** `201 Created` con datos de la versión final, incluidos `numero`, `nombre_archivo` y datos de copyright; no expone rutas privadas.
- **Errores documentados:** `400` validación/estado/plazo, `401` sesión inválida, `403` rol o autor no permitido, `404` artículo inexistente y `503` almacenamiento no disponible. El formulario también trata `500` y fallos de red con mensajes genéricos.

## Pruebas

Framework añadido: Vitest, jsdom y Testing Library, porque el repositorio no tenía infraestructura de pruebas frontend. `npm test` ejecuta las pruebas de campos y validaciones, bloqueo, FormData, endpoint, porcentaje derivado del progreso Axios, respuesta exitosa, prevención de duplicados, errores y reintento.

## Validación ejecutada

- `npm test`: 12 pruebas aprobadas.
- `npm run build`: compilación correcta; Vite informa el aviso existente de bundle principal superior a 500 kB.
- ESLint sobre los archivos de la historia: correcto.
- `npm run lint` global: permanece fallando por errores preexistentes en el repositorio, incluidos `App.jsx`, `AssignEvaluatorsDialog.jsx`, `RegisterForm.jsx`, `SubmitArticleForm.jsx` y `AuthContext.jsx`. `ArticleDetailModal.jsx` también tiene un error preexistente en la inicialización de su efecto, fuera del cambio de HU-32.
