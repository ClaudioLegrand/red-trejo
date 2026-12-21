ALTER TABLE banners
    ADD COLUMN posicion INT NOT NULL DEFAULT 0;

UPDATE banners
SET posicion = id;
