package com.redtrejo.server.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "turnos_farmacia")
@Getter @Setter
@NoArgsConstructor 
public class TurnoFarmacia {

    @Id
    private LocalDate fecha;

    @ManyToOne(optional = false)
    @JoinColumn(name = "farmacia_id", nullable = false)
    private Farmacia farmacia;

}