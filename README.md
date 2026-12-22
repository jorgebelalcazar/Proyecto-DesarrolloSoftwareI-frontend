# Nexo · Front-end

Aplicación web de **Nexo**, el sistema de gestión científica de congresos académicos: postulación y arbitraje de artículos, avales, agenda del evento y dashboards por rol.

Proyecto del curso **Desarrollo de Software I** · Universidad del Valle · 2026-2.

| | |
|---|---|
| **Aplicación en producción** | https://nexo-chi-rust.vercel.app |
| **API (back-end)** | https://nexo-api-sq3j.onrender.com · [repositorio](https://github.com/jorgebelalcazar/proyecto-desarrollosoftwarei-backend) |

> El back-end usa el plan gratuito de Render: tras 15 minutos sin uso, la primera petición tarda cerca de un minuto mientras el servidor se enciende. El cliente espera hasta 70 segundos para cubrirlo.

## Tecnologías

| Área | Herramientas |
|---|---|
| Interfaz | React 19, Material UI 9, MUI X Date Pickers |
| Navegación | React Router 7 |
| Formularios y validación | React Hook Form, Zod |
| Comunicación con la API | Axios (JWT, rol activo y renovación automática de la sesión) |
| Gráficas | ApexCharts (`react-apexcharts`) |
| Fechas | Day.js en hora de Colombia (`America/Bogota`) |
| Seguridad | Google reCAPTCHA v2 |
| Pruebas | Vitest, Testing Library, jsdom |
| Construcción y despliegue | Vite, Vercel |

## Funcionalidades por rol

El usuario elige su **rol activo** en la barra superior; cada petición lo envía en el encabezado `X-Rol-Activo`.

- **Autor:** registro, postulación de artículos con coautores y PDF, versiones corregida y final, seguimiento de estados y dashboard con el próximo plazo.
- **Comité científico:** catálogo de artículos, asignación de jurados (manual y automática), evaluación con rúbrica, avales de presentación y publicación, generación, edición y publicación de la agenda, y dashboard de arbitraje.
- **Administrador:** gestión de usuarios y roles, configuración de la edición (plazos, salas y jornada) y dashboard general.
- **Todos:** inicio de sesión, recuperación de clave con PIN por correo, perfil y agenda general publicada.

## Ejecutar en local

Requisitos: **Node.js 20.19 o superior** y el back-end corriendo (ver su README).

```bash
npm ci                 # instala exactamente las versiones de package-lock.json
cp .env.example .env.local
npm run dev            # http://localhost:5173
```

Variables de `.env.local` (todo lo que empieza por `VITE_` queda visible en el navegador, así que **nunca** van aquí claves secretas):

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del back-end, sin `/` al final. Local: `http://127.0.0.1:8000` |
| `VITE_RECAPTCHA_SITE_KEY` | Clave **pública** de reCAPTCHA v2 (la secreta va solo en el back-end) |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm test` | Ejecuta las pruebas con Vitest |
| `npm run build` | Compila la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la versión compilada |
| `npm run lint` | Revisa el código con ESLint |

## Estructura

```
src/
├── api/          # Llamadas de la recuperación de clave
├── components/   # Pantallas y componentes de la interfaz
├── context/      # Sesión del usuario y rol activo (AuthContext)
├── pages/        # Páginas de configuración y recuperación de clave
├── schemas/      # Esquemas Zod compartidos
├── services/     # Servicios de la API (authService configura Axios)
├── utils/        # Utilidades (configuración de gráficas, errores del back)
├── validations/  # Validaciones de formularios
└── test/         # Configuración de las pruebas
```

## Despliegue

Vercel compila cada cambio en `main` con `npm run build` y publica `dist/`. El archivo `vercel.json` envía todas las rutas a `index.html` para que React Router las resuelva al recargar la página. En Vercel solo se configuran `VITE_API_URL` y `VITE_RECAPTCHA_SITE_KEY`; después de cambiarlas hay que volver a desplegar, porque Vite las fija al compilar.

## Equipo

Jorge Iván Belalcázar · Carlos Delgado Rendón · Santiago Duque Magaña · Alejandro Escudero Tabares · Juan Carlos Fuentes Mosquera · Jefferson Steven Trullot · Juan Camilo Valverde

Docente: Beatriz Florián Gaviria
