package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "clasificados", indexes = {
        @Index(name = "uk_clasificados_codigo_publico", columnList = "codigo_publico", unique = true)
})
@Getter @Setter
@NoArgsConstructor 
public class Clasificado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "codigo_publico", nullable = false, length = 120)
    private String codigoPublico;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false, length = 120)
    private String titulo;

    private Integer precio;

    @Column(nullable = false)
    private String estado; // "nuevo" o "usado"

    @Column(length = 80)
    private String barrio;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(length = 20)
    private String whatsapp;

    @Column(nullable = false)
    private Boolean activo = true;

    @Version
    @Column(nullable = false)
    private Integer version = 0;

    @Column(name = "creado_en", insertable = false, updatable = false)
    private LocalDateTime creadoEn;
}