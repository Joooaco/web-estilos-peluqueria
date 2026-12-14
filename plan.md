# Plan: web de estilos de peluquería

## Objetivo

Una web que funcione como repositorio de cortes y estilos de pelo (basado en `Plan_viejo.txt`).

- **Locales:** tienen un perfil donde publican sus trabajos (nombre, estilo genérico, descripción y varias fotos, como un carrete). Pueden compartir un link para la bio de Instagram u otras redes. Reciben reseñas.
- **Usuarios:** entran a la web (el login es opcional), buscan estilos por nombre genérico y eligen el tipo de búsqueda:
  - **General:** primero los locales mejor valorados.
  - **Por zona:** primero los locales más cercanos que hacen ese estilo o uno similar.
  - Los resultados muestran la foto, el nombre del local, la ubicación y la calificación con estrellas.
- **Detalle del estilo:** arriba el nombre del local (con link a su perfil) y la ubicación; abajo la foto; al costado el nombre que el local le da al estilo, el peluquero, el rango de precio (opcional) y las reseñas.
- **Reseñas:** se necesita iniciar sesión. Tienen de 1 a 5 estrellas, el peluquero que atendió y un comentario opcional. El perfil del usuario muestra su historial de reseñas.
- **Puntaje:** los usuarios puntúan a cada **peluquero**. El puntaje del **local** es el promedio de los puntajes de sus peluqueros.

## Referencias

| Parte | Referencia | Qué se toma |
|---|---|---|
| Panel del local | `sistema-peluqueria` (propio) | Estructura y funciones: login, barra lateral por módulos, tablas con buscador, ventanas para agregar y editar, turnos en calendario, ganancias, usuarios admin o de solo lectura |
| Web del usuario | `clone-pinterest` | Estructura: buscador arriba, grilla tipo mosaico, detalle de la imagen, botón "Guardar", perfil con guardados, login en ventana |

De las referencias se toma la estructura y lo que hacen, no los colores. El diseño visual es propio (sin logos, textos ni imágenes de Pinterest).

## Decisiones

- **Un solo backend:** Node + Express + MySQL + JWT, igual que sistema-peluqueria. No se usa Firebase.
- **Un solo frontend:** React + Vite + Tailwind. La web del usuario está en `/` y el panel del local en `/panel`.
- **Muchos locales:** cada dato del panel (peluqueros, clientes, servicios, turnos, trabajos) lleva `id_local`.
- **Cuentas:** una tabla `usuarios` con `tipo` (`cliente` o `local`) y, para los locales, `rol` (`admin` o `lectura`).
- **Reseñas solo con login**, y se guarda qué peluquero atendió.
- **Favoritos:** se agregó "Guardar" estilos (de clone-pinterest), aunque no estaba en el Plan_viejo.
- **Fotos:** se guardan en `backend/uploads/` (hasta 10 por trabajo, de 5 MB como máximo). Más adelante se pueden pasar a la nube.
- **Puerto:** en la PC de desarrollo el backend usa el 4001, porque el 4000 lo usa sistema-peluqueria.

## Pasos

### ✅ Paso 1: base de datos y backend para muchos locales
- Tablas: `locales`, `usuarios`, `peluqueros`, `clientes`, `servicios`, `turnos`, `trabajos`, `fotos_trabajo`, `resenas` y `favoritos`.
- Vistas: `v_puntaje_peluquero` y `v_puntaje_local` (el local es el promedio de sus peluqueros).
- Búsqueda general (por puntaje) y por zona (por distancia, con la fórmula de Haversine).
- Rutas: `/api/auth`, `/api/buscar`, `/api/estilos`, `/api/trabajos/:id`, `/api/locales/:slug`, `/api/resenas`, `/api/favoritos` y `/api/panel/*`.

### ✅ Paso 2: panel del local (estructura de sistema-peluqueria)
- Login y registro del local.
- **Vitrina:** Inicio (resumen y pasos para empezar), Trabajos (carrete de fotos), Peluqueros (con puntaje), Reseñas y Perfil público (con el link para Instagram y la ubicación).
- **Gestión:** Turnos (calendario), Clientes, Servicios, Ganancias (por día, semana, mes y año) y Usuarios (admin o solo lectura).

### ✅ Paso 3: web del usuario (estructura de clone-pinterest)
- Inicio con buscador, estilos populares y mosaico.
- Resultados de búsqueda general o por zona.
- Detalle del estilo: fotos, local, peluquero, precio, reseñas, formulario de reseña y estilos parecidos.
- Perfil del local: trabajos, reseñas y equipo.
- Mi perfil: guardados y mis reseñas (se pueden editar o borrar).
- Login y registro en una ventana.

### ✅ Extra: datos de ejemplo y GitHub
- `database/ejemplos.sql` con 3 locales, 10 trabajos con fotos, reseñas, turnos y cuentas de prueba.
- Repositorio privado en GitHub.

### ⏳ Paso 4: probar y publicar
- [ ] Probar todo en localhost con datos de ejemplo (en curso).
- [ ] Que un amigo lo pruebe y anotar lo que haya que mejorar.
- [ ] Elegir un hosting (por ejemplo, frontend en Vercel o Netlify, y backend y MySQL en Railway o Render).
- [ ] Mover las fotos a un almacenamiento en la nube (Cloudinary o S3), porque muchos hostings borran los archivos subidos.
- [ ] Configurar variables de entorno de producción (`JWT_SECRET` largo, `FRONTEND_URL` y datos de la base).
- [ ] Publicar y probar el recorrido completo en internet.

## Ideas para después (no están en el plan original)

- Recuperar la contraseña por correo (sistema-peluqueria ya tenía algo con nodemailer).
- Fotos de los peluqueros y foto de perfil del usuario.
- Pedir turno desde la web del usuario.
- Mapa con los locales en la búsqueda por zona.
- Moderar o responder reseñas desde el panel.
- Filtros extra: rango de precio y distancia máxima.

## Pendientes chicos

- En la PC de desarrollo se puede borrar `frontend/src/paginas/Proximamente.jsx`, que ya no se usa.
