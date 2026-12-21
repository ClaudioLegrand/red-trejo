package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "banners")
@Getter @Setter
@NoArgsConstructor 
public class Banner {

    @Id 
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 120)
    private String anunciante;

    @Column(nullable = false, length = 120)
    private String titulo;

    @Column(length = 160)
    private String detalle;

    @Column(length = 10)
    private String etiqueta;

    @Column(length = 15)
    private String sub;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(length = 255)
    private String condiciones;

    @Column(length = 20)
    private String whatsapp;

    @Column(name = "imagen_url", length = 255)
    private String imagen;

    @Column(nullable = false)
    private Integer clics = 0;

    @Column(nullable = false)
    private Integer posicion = 0;

    @Column(nullable = false)
    private Boolean activo;

    @Column(nullable = false)
    private LocalDate vence;

    @Column(name = "modo_apertura", nullable = false, length = 20)
    private String modoApertura = "perfil";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "profesional_id",
            foreignKey = @ForeignKey(name = "fk_banners_profesional")
    )
    private Profesional profesional;
}