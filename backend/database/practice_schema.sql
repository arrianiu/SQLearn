-- SQLearn practice database (separate from sqlearn-db application schema)

CREATE DATABASE sqlearn_practice;
USE sqlearn_practice;

-- Drop in dependency order so the script can be re-run
DROP TABLE IF EXISTS enrollments;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS departments;

CREATE TABLE departments (
  id       INT PRIMARY KEY,
  name     VARCHAR(100) NOT NULL,
  building VARCHAR(100) NOT NULL
);

CREATE TABLE students (
  id            INT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  age           INT NOT NULL,
  email         VARCHAR(150) NULL,
  year_level    INT NOT NULL,            -- 1 to 4
  department_id INT NULL,
  city          VARCHAR(100) NOT NULL
);

CREATE TABLE courses (
  id            INT PRIMARY KEY,
  title         VARCHAR(150) NOT NULL,
  credits       INT NOT NULL,
  department_id INT NOT NULL
);

CREATE TABLE enrollments (
  id         INT PRIMARY KEY,
  student_id INT NOT NULL,
  course_id  INT NOT NULL,
  semester   VARCHAR(10) NOT NULL,       -- '2025-1', '2025-2', '2026-1'
  score      DECIMAL(5,2) NULL           -- NULL = still in progress
);

INSERT INTO departments (id, name, building) VALUES
(1, 'Computer Science',        'Engineering Hall'),
(2, 'Mathematics',             'Science Building'),
(3, 'Business Administration', 'Commerce Building'),
(4, 'Psychology',              'Humanities Hall'),
(5, 'Fine Arts',               'Arts Center');

INSERT INTO students (id, name, age, email, year_level, department_id, city) VALUES
(1,  'Maria Santos',       19, 'maria.santos@school.edu',       1, 1,    'Quezon City'),
(2,  'Juan Dela Cruz',     21, 'juan.delacruz@school.edu',      3, 1,    'Manila'),
(3,  'Ana Reyes',          18, NULL,                            1, 2,    'Makati'),
(4,  'Carlo Mendoza',      20, 'carlo.mendoza@school.edu',      2, 1,    'Pasig'),
(5,  'Isabel Garcia',      22, 'isabel.garcia@school.edu',      4, 3,    'Quezon City'),
(6,  'Miguel Torres',      19, 'miguel.torres@school.edu',      1, 2,    'Taguig'),
(7,  'Sofia Ramirez',      20, 'sofia.ramirez@school.edu',      2, 3,    'Manila'),
(8,  'Rafael Cruz',        23, 'rafael.cruz@school.edu',        4, 1,    'Makati'),
(9,  'Bianca Lim',         18, 'bianca.lim@school.edu',         1, 4,    'Pasig'),
(10, 'Gabriel Aquino',     21, 'gabriel.aquino@school.edu',     3, 2,    'Quezon City'),
(11, 'Patricia Bautista',  19, 'patricia.bautista@school.edu',  1, 3,    'Taguig'),
(12, 'Daniel Villanueva',  22, 'daniel.villanueva@school.edu',  4, 4,    'Manila'),
(13, 'Camille Navarro',    20, 'camille.navarro@school.edu',    2, 1,    'Quezon City'),
(14, 'Joaquin Flores',     21, 'joaquin.flores@school.edu',     3, 3,    'Makati'),
(15, 'Hannah Castillo',    18, 'hannah.castillo@school.edu',    1, 2,    'Pasig'),
(16, 'Lucas Fernandez',    20, 'lucas.fernandez@school.edu',    2, 4,    'Taguig'),
(17, 'Andrea Pascual',     19, 'andrea.pascual@school.edu',     1, 1,    'Manila'),
(18, 'Marco Salazar',      24, 'marco.salazar@school.edu',      4, NULL, 'Quezon City'),
(19, 'Nicole Domingo',     20, 'nicole.domingo@school.edu',     2, 3,    'Pasig'),
(20, 'Paolo Gonzales',     22, 'paolo.gonzales@school.edu',     3, 1,    'Makati');

INSERT INTO courses (id, title, credits, department_id) VALUES
(1,  'Introduction to Programming', 3, 1),
(2,  'Data Structures',             3, 1),
(3,  'Database Systems',            3, 1),
(4,  'Calculus I',                  4, 2),
(5,  'Linear Algebra',              3, 2),
(6,  'Principles of Management',    3, 3),
(7,  'Financial Accounting',        3, 3),
(8,  'Introduction to Psychology',  3, 4),
(9,  'Research Methods',            3, 4),
(10, 'Digital Art Basics',          2, 5);

INSERT INTO enrollments (id, student_id, course_id, semester, score) VALUES
(1,  1,  1, '2025-1', 92.50), (2,  1,  4, '2025-1', 88.00), (3,  1,  8, '2025-2', 90.00),
(4,  2,  2, '2025-1', 85.00), (5,  2,  3, '2025-2', 78.50), (6,  2,  1, '2026-1', NULL),
(7,  3,  4, '2025-1', 95.00), (8,  3,  5, '2025-2', 91.00), (9,  3,  1, '2026-1', NULL),
(10, 4,  1, '2025-1', 72.00), (11, 4,  2, '2025-2', 68.50), (12, 4,  4, '2025-1', 75.00),
(13, 5,  8, '2025-1', 89.00), (14, 5,  9, '2025-2', 93.50),
(15, 6,  4, '2025-2', 81.00), (16, 6,  5, '2026-1', NULL),
(17, 7,  6, '2025-1', 87.00), (18, 7,  7, '2025-2', 84.00),
(19, 8,  3, '2025-1', 79.00), (20, 8,  2, '2025-2', 82.50),
(21, 9,  8, '2025-1', 94.00), (22, 9,  9, '2026-1', NULL),
(23, 10, 4, '2025-1', 65.00), (24, 10, 5, '2025-2', 70.00),
(25, 11, 6, '2025-1', 90.50), (26, 11, 7, '2026-1', NULL),
(27, 12, 8, '2025-2', 77.00),
(28, 13, 1, '2025-1', 98.00), (29, 13, 3, '2025-2', 96.50),
(30, 14, 6, '2025-1', 73.50), (31, 14, 7, '2025-2', 80.00),
(32, 15, 4, '2025-1', 88.50),
(33, 16, 9, '2025-1', 83.00), (34, 16, 8, '2026-1', NULL),
(35, 17, 1, '2025-2', 91.50), (36, 17, 2, '2026-1', NULL),
(37, 18, 8, '2025-1', 86.00),
(38, 19, 6, '2026-1', NULL), (39, 19, 7, '2025-2', 92.00);

-- Restricted account for the playground: read-only, practice schema only.
-- Replace the password and run this separately from the data load.
-- CREATE USER 'sqlearn_reader'@'%' IDENTIFIED BY 'CHANGE_ME';
-- GRANT SELECT ON sqlearn_practice.* TO 'sqlearn_reader'@'%';