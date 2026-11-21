package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios")
@Getter @Setter
@NoArgsConstructor 
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "google_id", length = 128, unique = true)
    private String googleId;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 160, unique = true)
    private String email;

    @Column(name = "es_admin", nullable = false)
    private Boolean esAdmin = false;

    @Column(nullable = false)
    private Boolean suspendido = false;

    @Column(name = "creado_en", insertable = false, updatable = false)
    private LocalDateTime creadoEn;
}