-- Crea la base de datos de pruebas al inicializar el contenedor por primera vez.
SELECT 'CREATE DATABASE documental_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'documental_test')\gexec
