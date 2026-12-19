package com.redtrejo.server.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "eventos_metrica")
public class EventoMetrica {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String tipo;

    @Column(name = "destino_id", nullable = false, length = 120)
    private String destinoId;

    @Column(nullable = false, length = 80)
    private String origen;

    @Column(columnDefinition = "TEXT")
    private String metadatos;

    @Column(name = "creado_en", nullable = false, updatable = false)
    private LocalDateTime creadoEn;

    public EventoMetrica() {}

    public EventoMetrica(String tipo, String destinoId, String origen, String metadatos) {
        this.tipo = tipo;
        this.destinoId = destinoId;
        this.origen = origen;
        this.metadatos = metadatos;
    }

    @PrePersist
    void alCrear() {
        if (creadoEn == null) creadoEn = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getTipo() { return tipo; }
    public String getDestinoId() { return destinoId; }
    public String getOrigen() { return origen; }
    public String getMetadatos() { return metadatos; }
    public LocalDateTime getCreadoEn() { return creadoEn; }
}
