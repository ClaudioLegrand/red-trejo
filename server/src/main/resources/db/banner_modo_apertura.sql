-- Cambios aditivos: los banners existentes mantienen el comportamiento de perfil.
ALTER TABLE banners
    ADD COLUMN modo_apertura VARCHAR(20) NOT NULL DEFAULT 'perfil';
