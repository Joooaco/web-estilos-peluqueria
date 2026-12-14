-- Web de estilos de peluquería: esquema multi-local (MySQL 8)
-- Importar en Laragon/HeidiSQL o con: mysql -u root < schema.sql

CREATE DATABASE IF NOT EXISTS `web_estilos` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `web_estilos`;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW IF EXISTS v_puntaje_local;
DROP VIEW IF EXISTS v_puntaje_peluquero;
DROP TABLE IF EXISTS favoritos, resenas, fotos_trabajo, trabajos, turnos, servicios, clientes, peluqueros, usuarios, locales;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------
-- Locales (cada peluquería que se registra en la web)
-- ---------------------------------------------------------------
CREATE TABLE locales (
  id_local      INT AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  slug          VARCHAR(120) NOT NULL UNIQUE,          -- para el link público: /local/<slug>
  descripcion   VARCHAR(500),
  direccion     VARCHAR(200),
  zona          VARCHAR(100),                          -- barrio / ciudad, para mostrar
  latitud       DECIMAL(10,7),
  longitud      DECIMAL(10,7),
  telefono      VARCHAR(45),
  instagram     VARCHAR(100),
  foto_perfil   VARCHAR(255),
  creado_en     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------
-- Usuarios: un solo login para clientes de la web y para el personal de los locales
--   tipo = 'cliente' -> usuario de la web (busca estilos, deja reseñas)
--   tipo = 'local'   -> cuenta del panel de un local (rol admin = todo, lectura = solo ver)
-- ---------------------------------------------------------------
CREATE TABLE usuarios (
  id_usuario    INT AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  apellido      VARCHAR(100),
  correo        VARCHAR(120) NOT NULL UNIQUE,
  pass          VARCHAR(255) NOT NULL,                 -- hash bcrypt
  tipo          ENUM('cliente','local') NOT NULL DEFAULT 'cliente',
  id_local      INT NULL,
  rol           ENUM('admin','lectura') NULL,          -- solo para tipo = 'local'
  foto_perfil   VARCHAR(255),
  estado        ENUM('A','B') NOT NULL DEFAULT 'A',
  creado_en     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_local) REFERENCES locales(id_local) ON DELETE CASCADE
);

-- ---------------------------------------------------------------
-- Peluqueros (antes "empleados"), cada uno pertenece a un local
-- ---------------------------------------------------------------
CREATE TABLE peluqueros (
  id_peluquero  INT AUTO_INCREMENT PRIMARY KEY,
  id_local      INT NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  apellido      VARCHAR(100),
  correo        VARCHAR(120),
  telefono      VARCHAR(45),
  foto          VARCHAR(255),
  activo        TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (id_local) REFERENCES locales(id_local) ON DELETE CASCADE
);

-- ---------------------------------------------------------------
-- Gestión interna del local (igual que sistema-peluqueria, ahora con id_local)
-- ---------------------------------------------------------------
CREATE TABLE clientes (
  id_cliente    INT AUTO_INCREMENT PRIMARY KEY,
  id_local      INT NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  apellido      VARCHAR(100),
  correo        VARCHAR(120),
  telefono      VARCHAR(45),
  UNIQUE KEY uq_cliente_tel (id_local, telefono),
  FOREIGN KEY (id_local) REFERENCES locales(id_local) ON DELETE CASCADE
);

CREATE TABLE servicios (
  id_servicio   INT AUTO_INCREMENT PRIMARY KEY,
  id_local      INT NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  descripcion   VARCHAR(255),
  precio        DECIMAL(10,2),
  FOREIGN KEY (id_local) REFERENCES locales(id_local) ON DELETE CASCADE
);

CREATE TABLE turnos (
  id_turno      INT AUTO_INCREMENT PRIMARY KEY,
  id_local      INT NOT NULL,
  fecha         DATE NOT NULL,
  hora          TIME NOT NULL,
  id_cliente    INT,
  id_peluquero  INT,
  id_servicio   INT,
  FOREIGN KEY (id_local)     REFERENCES locales(id_local)        ON DELETE CASCADE,
  FOREIGN KEY (id_cliente)   REFERENCES clientes(id_cliente)     ON DELETE SET NULL,
  FOREIGN KEY (id_peluquero) REFERENCES peluqueros(id_peluquero) ON DELETE SET NULL,
  FOREIGN KEY (id_servicio)  REFERENCES servicios(id_servicio)   ON DELETE SET NULL
);

-- ---------------------------------------------------------------
-- Trabajos publicados (el "carrete" del local)
-- ---------------------------------------------------------------
CREATE TABLE trabajos (
  id_trabajo      INT AUTO_INCREMENT PRIMARY KEY,
  id_local        INT NOT NULL,
  id_peluquero    INT,
  nombre          VARCHAR(120) NOT NULL,               -- cómo lo llama el local
  estilo_generico VARCHAR(100) NOT NULL,               -- nombre genérico para buscar (ej: "fade", "mullet")
  descripcion     VARCHAR(1000),
  precio_min      DECIMAL(10,2) NULL,                  -- rango de precio opcional
  precio_max      DECIMAL(10,2) NULL,
  creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_local)     REFERENCES locales(id_local)        ON DELETE CASCADE,
  FOREIGN KEY (id_peluquero) REFERENCES peluqueros(id_peluquero) ON DELETE SET NULL,
  INDEX idx_estilo (estilo_generico)
);

CREATE TABLE fotos_trabajo (
  id_foto     INT AUTO_INCREMENT PRIMARY KEY,
  id_trabajo  INT NOT NULL,
  url         VARCHAR(255) NOT NULL,
  orden       INT NOT NULL DEFAULT 0,                  -- la de orden 0 es la portada
  FOREIGN KEY (id_trabajo) REFERENCES trabajos(id_trabajo) ON DELETE CASCADE
);

-- ---------------------------------------------------------------
-- Reseñas: las deja un usuario logueado, puntúa al PELUQUERO (1 a 5)
-- ---------------------------------------------------------------
CREATE TABLE resenas (
  id_resena     INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario    INT NOT NULL,
  id_local      INT NOT NULL,
  id_peluquero  INT NOT NULL,
  id_trabajo    INT NULL,                              -- el estilo que se hizo (opcional)
  estrellas     TINYINT NOT NULL,
  comentario    VARCHAR(1000),
  creado_en     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (estrellas BETWEEN 1 AND 5),
  FOREIGN KEY (id_usuario)   REFERENCES usuarios(id_usuario)     ON DELETE CASCADE,
  FOREIGN KEY (id_local)     REFERENCES locales(id_local)        ON DELETE CASCADE,
  FOREIGN KEY (id_peluquero) REFERENCES peluqueros(id_peluquero) ON DELETE CASCADE,
  FOREIGN KEY (id_trabajo)   REFERENCES trabajos(id_trabajo)     ON DELETE SET NULL
);

-- ---------------------------------------------------------------
-- Favoritos: estilos que el usuario guarda (como "Guardar" en un tablero)
-- ---------------------------------------------------------------
CREATE TABLE favoritos (
  id_usuario  INT NOT NULL,
  id_trabajo  INT NOT NULL,
  creado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario, id_trabajo),
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
  FOREIGN KEY (id_trabajo) REFERENCES trabajos(id_trabajo) ON DELETE CASCADE
);

-- ---------------------------------------------------------------
-- Puntajes
--   peluquero = promedio de sus reseñas
--   local     = promedio de los puntajes de sus peluqueros (no de todas las reseñas)
-- ---------------------------------------------------------------
CREATE VIEW v_puntaje_peluquero AS
SELECT p.id_peluquero, p.id_local,
       ROUND(AVG(r.estrellas), 2) AS puntaje,
       COUNT(r.id_resena)         AS cantidad_resenas
FROM peluqueros p
LEFT JOIN resenas r ON r.id_peluquero = p.id_peluquero
GROUP BY p.id_peluquero, p.id_local;

CREATE VIEW v_puntaje_local AS
SELECT l.id_local,
       ROUND(AVG(vp.puntaje), 2)                  AS puntaje,
       COALESCE(SUM(vp.cantidad_resenas), 0)      AS cantidad_resenas
FROM locales l
LEFT JOIN v_puntaje_peluquero vp ON vp.id_local = l.id_local AND vp.puntaje IS NOT NULL
GROUP BY l.id_local;
