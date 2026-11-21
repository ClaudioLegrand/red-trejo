package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalTime;

@Entity
@Table(name = "colectivos")
@Getter @Setter
@NoArgsConstructor 
public class Colectivo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String sentido; // "entrada" o "salida"

    @Column(nullable = false)
    private LocalTime hora;

    @Column(nullable = false, length = 80)
    private String ciudad;

    @Column(nullable = false)
    private String dias;

}