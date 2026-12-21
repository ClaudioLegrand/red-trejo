-- Ejecutar una sola vez antes de desplegar la versión que requiere codigo_publico.
-- Requiere MySQL 8.0.4+ (REGEXP_REPLACE).
ALTER TABLE profesionales ADD COLUMN codigo_publico VARCHAR(120) NULL;
ALTER TABLE clasificados ADD COLUMN codigo_publico VARCHAR(120) NULL;

UPDATE profesionales
SET codigo_publico = CONCAT(
    COALESCE(
        NULLIF(
            TRIM(BOTH '-' FROM LEFT(REGEXP_REPLACE(
                REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
                    LOWER(COALESCE(nombre, '')),
                    'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u'), 'ñ', 'n'),
                '[^a-z0-9]+', '-'
            ), 100)),
            ''
        ),
        'servicio'
    ),
    '-',
    SUBSTRING(REPLACE(UUID(), '-', ''), 1, 8)
);

UPDATE clasificados
SET codigo_publico = CONCAT(
    COALESCE(
        NULLIF(
            TRIM(BOTH '-' FROM LEFT(REGEXP_REPLACE(
                REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
                    LOWER(COALESCE(titulo, '')),
                    'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u'), 'ñ', 'n'),
                '[^a-z0-9]+', '-'
            ), 100)),
            ''
        ),
        'publicacion'
    ),
    '-',
    SUBSTRING(REPLACE(UUID(), '-', ''), 1, 8)
);

ALTER TABLE profesionales MODIFY codigo_publico VARCHAR(120) NOT NULL;
ALTER TABLE clasificados MODIFY codigo_publico VARCHAR(120) NOT NULL;

CREATE UNIQUE INDEX uk_profesionales_codigo_publico
    ON profesionales (codigo_publico);
CREATE UNIQUE INDEX uk_clasificados_codigo_publico
    ON clasificados (codigo_publico);
