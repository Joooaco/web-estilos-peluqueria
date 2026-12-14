# Web de estilos de peluquería

Web donde los locales publican sus trabajos (cortes y estilos con fotos) y los usuarios los buscan, ven los locales y dejan reseñas.

- **Vista del usuario** (`/`): buscador de estilos, resultados en mosaico, detalle del estilo, perfil del local y perfil propio con su historial de reseñas.
- **Panel del local** (`/panel`): trabajos (carrete de fotos), peluqueros, reseñas, clientes, turnos, servicios, ganancias y usuarios.

## Estado

El plan completo, con las decisiones y los próximos pasos, está en [plan.md](plan.md).

- [x] **Paso 1:** base de datos y backend multi-local
- [x] **Paso 2:** panel del local
- [x] **Paso 3:** web del usuario
- [ ] **Paso 4:** unir todo y publicar

## Puntajes

Los usuarios puntúan a cada **peluquero** (de 1 a 5). El puntaje del **local** es el promedio de los puntajes de sus peluqueros, no el promedio de todas las reseñas. Lo calculan las vistas `v_puntaje_peluquero` y `v_puntaje_local`.

## Cómo levantarlo (Laragon)

1. Importá `database/schema.sql` en MySQL (HeidiSQL → Archivo → Ejecutar archivo SQL). Crea la base `web_estilos`.
   Para tener datos de prueba, ejecutá después `database/ejemplos.sql` (cuentas y contraseñas al principio del archivo).
2. En `backend/`, copiá `.env.example` como `.env` y completá el usuario y la contraseña de MySQL, y un `JWT_SECRET` propio.
3. Dentro de `backend/`:
   ```
   npm install
   npm run dev
   ```
   La API queda en `http://localhost:4001`.
4. En otra terminal, dentro de `frontend/`, copiá `.env.example` como `.env` y corré:
   ```
   npm install
   npm run dev
   ```
   La web queda en `http://localhost:5173`. El panel del local está en `http://localhost:5173/panel` (desde ahí podés registrar un local).

## Frontend

React + Vite + Tailwind. Las carpetas principales son:
- `src/web/`: web del usuario (inicio, búsqueda, detalle del estilo, perfil del local, mi perfil)
- `src/panel/`: secciones del panel del local
- `src/paginas/`: login y registro
- `src/ui/`: componentes compartidos (modal, estrellas, buscador)
- `src/api.js`: conexión con el backend

## API

| Método | Ruta | Quién | Qué hace |
|---|---|---|---|
| POST | `/api/auth/registro` | público | Crear cuenta de usuario |
| POST | `/api/auth/registro-local` | público | Crear local + su usuario admin |
| POST | `/api/auth/login` | público | Iniciar sesión (devuelve el token) |
| GET | `/api/auth/yo` | logueado | Datos del usuario |
| GET | `/api/buscar?q=fade&modo=general` | público | Estilos, con los locales mejor valorados primero |
| GET | `/api/buscar?q=fade&modo=zona&lat=..&lng=..&radio_km=30` | público | Estilos, con los locales más cercanos primero |
| GET | `/api/estilos?q=fa` | público | Sugerencias para el buscador |
| GET | `/api/trabajos/:id` | público | Detalle del estilo: fotos, local, peluquero, precio y reseñas |
| GET | `/api/locales/:slug` | público | Perfil del local: puntaje, peluqueros y carrete |
| GET | `/api/locales/:slug/resenas` | público | Reseñas del local |
| POST | `/api/resenas` | usuario | Dejar una reseña `{id_peluquero, id_trabajo?, estrellas, comentario?}` |
| GET | `/api/resenas/mias` | usuario | Historial de reseñas del usuario |
| GET | `/api/favoritos` (y `/ids`) | usuario | Estilos guardados |
| POST/DELETE | `/api/favoritos/:idTrabajo` | usuario | Guardar o quitar un estilo |
| PUT/DELETE | `/api/resenas/:id` | usuario | Editar o borrar una reseña propia |
| GET/PUT | `/api/panel/local` | local | Ver y editar el perfil del local (con foto) |
| CRUD | `/api/panel/trabajos` | local | Trabajos con fotos (`multipart`, campo `fotos`, hasta 10) |
| DELETE | `/api/panel/trabajos/:id/fotos/:idFoto` | local | Borrar una foto |
| CRUD | `/api/panel/peluqueros`, `/servicios`, `/clientes`, `/turnos` | local | Gestión interna |
| GET | `/api/panel/resenas` | local | Reseñas recibidas y puntaje por peluquero |
| GET | `/api/panel/ganancias?periodo=dia\|semana\|mes\|anio` | local | Ingresos por turnos |
| GET/POST/DELETE | `/api/panel/usuarios` | local | Usuarios del panel (`admin` o `lectura`) |

Para las rutas con login hay que mandar el header `Authorization: Bearer <token>`. Un usuario `lectura` del panel solo puede usar GET.

Las fotos se guardan en `backend/uploads/` y se sirven en `/uploads/...`.
