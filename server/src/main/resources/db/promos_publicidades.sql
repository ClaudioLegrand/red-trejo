-- Ejecutar una sola vez antes de desplegar la versión que requiere promociones y vínculo banner-profesional.
-- Cambios aditivos: conserva las publicaciones y publicidades existentes.
ALTER TABLE profesionales
    ADD COLUMN promocion TEXT NULL,
    ADD COLUMN promo_activa TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN promo_hasta DATE NULL;

ALTER TABLE banners
    ADD COLUMN profesional_id INT NULL,
    ADD INDEX ix_banners_profesional_id (profesional_id),
    ADD CONSTRAINT fk_banners_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales(id)
        ON DELETE SET NULL;
