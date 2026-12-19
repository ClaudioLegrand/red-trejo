CREATE TABLE IF NOT EXISTS eventos_metrica (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tipo VARCHAR(40) NOT NULL,
    destino_id VARCHAR(120) NOT NULL,
    origen VARCHAR(80) NOT NULL,
    metadatos TEXT NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_eventos_metrica_tipo_origen (tipo, origen),
    INDEX idx_eventos_metrica_tipo_destino (tipo, destino_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
