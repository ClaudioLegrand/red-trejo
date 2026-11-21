package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "categorias")
@Getter @Setter
@NoArgsConstructor 
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String tipo; // "servicio" o "clasificado"

    @Column(nullable = false, length = 60)
    private String grupo;

    @Column(nullable = false, length = 40)
    private String slug;

    @Column(nullable = false, length = 60)
    private String nombre;

    @Column(nullable = false, length = 40)
    private String icono;

    @Column(length = 255)
    private String claves;

    @Column(nullable = false)
    private Integer orden;

    @Column(nullable = false)
    private Boolean activa;

}
