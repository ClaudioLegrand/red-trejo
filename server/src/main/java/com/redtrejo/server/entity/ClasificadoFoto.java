package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "clasificado_fotos")
@Getter @Setter
@NoArgsConstructor 
public class ClasificadoFoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clasificado_id", nullable = false)
    private Clasificado clasificado;

    @Column(nullable = false, length = 255)
    private String url;

    @Column(nullable = false)
    private Integer posicion;
}