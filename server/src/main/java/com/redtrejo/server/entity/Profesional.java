package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "profesionales", indexes = {
        @Index(name = "uk_profesionales_codigo_publico", columnList = "codigo_publico", unique = true)
})
@Getter @Setter
@NoArgsConstructor
public class Profesional {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "codigo_publico", nullable = false, length = 120)
    private String codigoPublico;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(length = 25)
    private String telefono;

    @Column(length = 20)
    private String whatsapp;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(length = 120)
    private String direccion;

    @Column(length = 255)
    private String horarios;

    @Column(columnDefinition = "json")
    private String disponibilidad;

    @Column(name = "urgencias_24hs", nullable = false)
    private Boolean urgencias24 = false;

    @Column(nullable = false)
    private String plan = "gratuito";

    @Column(nullable = false)
    private Boolean verificado = false;

    @Column(name = "interes_premium", nullable = false)
    private Boolean interesPremium = false;

    @Column(name = "premium_hasta")
    private LocalDate premiumHasta;

    @Column(columnDefinition = "TEXT")
    private String promocion;

    @Column(name = "promo_activa", nullable = false)
    private Boolean promoActiva = false;

    @Column(name = "promo_hasta")
    private LocalDate promoHasta;

    @Column(nullable = false)
    private Boolean activo = true;

    @Column(name = "promedio_estrellas", precision = 2, scale = 1, insertable = false, updatable = false)
    private BigDecimal promedioEstrellas;

    @Column(name = "total_calificaciones", insertable = false, updatable = false)
    private Integer totalCalificaciones;

    @Version
    @Column(nullable = false)
    private Integer version = 0;

    @Column(name = "creado_en", insertable = false, updatable = false)
    private LocalDateTime creadoEn;
}