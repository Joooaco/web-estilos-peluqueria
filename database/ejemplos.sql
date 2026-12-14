-- Datos de ejemplo para probar la web. Importar DESPUÉS de schema.sql.
-- Las fotos están en backend/uploads/ejemplos/.
-- Todas las cuentas tienen la contraseña: 123456
--   Panel (admin):        ana@demo.com (Barbería Sur), beto@demo.com (Corte Norte), caro@demo.com (Rulos Studio)
--   Panel (solo lectura): lectura@demo.com (Barbería Sur)
--   Usuarios de la web:   sofi@demo.com, tomi@demo.com

USE `web_estilos`;
SET NAMES utf8mb4;
SET @pass = '$2b$10$8Ixasoo8KmtN5hsT5sEzDeeyIEjeVnkMxbgWKtoYvSTKkMGf54SLW';

INSERT INTO locales (id_local, nombre, slug, descripcion, direccion, zona, latitud, longitud, telefono, instagram, foto_perfil) VALUES
(1, 'Barbería Sur',  'barberia-sur',  'Barbería clásica y moderna. Especialistas en fade y barba.', 'Thames 1500',     'Palermo, CABA',   -34.5880000, -58.4300000, '1145678901', '@barberiasur',  '/uploads/ejemplos/local-1.jpg'),
(2, 'Corte Norte',   'corte-norte',   'Cortes para toda la familia, frente al río.',               'Cazón 900',       'Tigre',           -34.4250000, -58.5800000, '1156789012', '@cortenorte',   '/uploads/ejemplos/local-2.jpg'),
(3, 'Rulos Studio',  'rulos-studio',  'Peluquería especializada en rulos, capas y color.',          'Rivadavia 5000',  'Caballito, CABA', -34.6180000, -58.4400000, '1167890123', '@rulos.studio', '/uploads/ejemplos/local-3.jpg');

INSERT INTO usuarios (id_usuario, nombre, apellido, correo, pass, tipo, id_local, rol) VALUES
(1, 'Ana',     'Gómez',  'ana@demo.com',     @pass, 'local',   1, 'admin'),
(2, 'Beto',    'Ruiz',   'beto@demo.com',    @pass, 'local',   2, 'admin'),
(3, 'Caro',    'Díaz',   'caro@demo.com',    @pass, 'local',   3, 'admin'),
(4, 'Lectura', 'Sur',    'lectura@demo.com', @pass, 'local',   1, 'lectura'),
(5, 'Sofi',    'López',  'sofi@demo.com',    @pass, 'cliente', NULL, NULL),
(6, 'Tomi',    'Pérez',  'tomi@demo.com',    @pass, 'cliente', NULL, NULL);

INSERT INTO peluqueros (id_peluquero, id_local, nombre, apellido, telefono) VALUES
(1, 1, 'Lucas', 'Fernández', '1111111111'),
(2, 1, 'Mica',  'Sosa',      '1122222222'),
(3, 2, 'Nico',  'Romero',    '1133333333'),
(4, 2, 'Vale',  'Torres',    '1144444444'),
(5, 3, 'Juli',  'Acosta',    '1155555555'),
(6, 3, 'Flor',  'Medina',    '1166666666');

INSERT INTO servicios (id_servicio, id_local, nombre, descripcion, precio) VALUES
(1, 1, 'Corte',            'Corte de pelo',           7000),
(2, 1, 'Corte + barba',    'Corte y perfilado',       9500),
(3, 2, 'Corte',            'Corte de pelo',           6000),
(4, 2, 'Barba',            'Perfilado de barba',      4000),
(5, 3, 'Corte y peinado',  'Corte con peinado',      11000),
(6, 3, 'Definición rulos', 'Tratamiento para rulos', 14000);

INSERT INTO clientes (id_cliente, id_local, nombre, apellido, correo, telefono) VALUES
(1, 1, 'Juan',   'Pérez',    'juan@mail.com',   '1170000001'),
(2, 1, 'Martín', 'García',   NULL,              '1170000002'),
(3, 2, 'Lucía',  'Benítez',  'lucia@mail.com',  '1170000003'),
(4, 3, 'Paula',  'Herrera',  NULL,              '1170000004');

-- Turnos alrededor de hoy (así aparecen en el calendario y en "Turnos de hoy")
INSERT INTO turnos (id_local, fecha, hora, id_cliente, id_peluquero, id_servicio) VALUES
(1, CURDATE(),                          '10:00', 1, 1, 1),
(1, CURDATE(),                          '15:30', 2, 2, 2),
(1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '11:00', 1, 1, 2),
(1, DATE_SUB(CURDATE(), INTERVAL 35 DAY),'17:00', 2, 2, 1),
(1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '12:00', 2, 1, 1),
(2, CURDATE(),                          '16:00', 3, 3, 3),
(3, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '18:00', 4, 6, 6);

INSERT INTO trabajos (id_trabajo, id_local, id_peluquero, nombre, estilo_generico, descripcion, precio_min, precio_max) VALUES
(1,  1, 1, 'Fade con línea marcada', 'fade',     'Degradé bajo con línea lateral a navaja.', 7000, 8500),
(2,  1, 2, 'Mullet moderno',         'mullet',   'Mullet texturizado con laterales cortos.', 8000, NULL),
(3,  1, 1, 'Barba perfilada',        'barba',    'Perfilado con toalla caliente.',           NULL, NULL),
(4,  1, 2, 'Buzz cut',               'buzz cut', 'Rapado parejo al 2.',                      5000, NULL),
(5,  2, 3, 'Fade norteño',           'fade',     'Mid fade con flequillo texturizado.',      6000, 7000),
(6,  2, 4, 'Mullet clásico',         'mullet',   'Mullet ochentoso, largo atrás.',           7000, NULL),
(7,  3, 6, 'Rulos definidos',        'rulos',    'Corte en seco respetando el rulo.',       12000, 15000),
(8,  3, 5, 'Rulos con fade',         'rulos',    'Rulos arriba y degradé en los costados.', 11000, NULL),
(9,  3, 6, 'Bob corto',              'bob',      'Bob a la altura de la mandíbula.',        10000, NULL),
(10, 3, 5, 'Corte en capas',         'capas',    'Capas largas con movimiento.',             9000, 11000);

INSERT INTO fotos_trabajo (id_trabajo, url, orden) VALUES
(1, '/uploads/ejemplos/fade-1.jpg', 0),   (1, '/uploads/ejemplos/fade-2.jpg', 1),
(2, '/uploads/ejemplos/mullet-1.jpg', 0),
(3, '/uploads/ejemplos/barba-1.jpg', 0),
(4, '/uploads/ejemplos/buzz-1.jpg', 0),
(5, '/uploads/ejemplos/fade-2.jpg', 0),   (5, '/uploads/ejemplos/fade-1.jpg', 1),
(6, '/uploads/ejemplos/mullet-2.jpg', 0),
(7, '/uploads/ejemplos/rulos-1.jpg', 0),  (7, '/uploads/ejemplos/rulos-2.jpg', 1),
(8, '/uploads/ejemplos/rulos-2.jpg', 0),
(9, '/uploads/ejemplos/bob-1.jpg', 0),    (9, '/uploads/ejemplos/bob-2.jpg', 1),
(10, '/uploads/ejemplos/capas-1.jpg', 0);

INSERT INTO resenas (id_usuario, id_local, id_peluquero, id_trabajo, estrellas, comentario) VALUES
(5, 1, 1, 1,    5, 'Quedó idéntico a la foto, súper prolijo.'),
(6, 1, 1, 1,    5, 'Lucas es un crack con el fade.'),
(5, 1, 2, 2,    4, 'Muy bueno, la próxima un poco más corto atrás.'),
(6, 2, 3, 5,    3, 'Bien, pero tuve que esperar bastante.'),
(5, 3, 6, 7,    5, 'Por fin alguien que sabe cortar rulos.'),
(6, 3, 5, 10,   4, NULL);

INSERT INTO favoritos (id_usuario, id_trabajo) VALUES (5, 7), (5, 1), (6, 2);
