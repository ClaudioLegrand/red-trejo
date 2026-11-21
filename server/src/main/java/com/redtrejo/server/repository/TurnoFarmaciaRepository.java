package com.redtrejo.server.repository;

import com.redtrejo.server.entity.TurnoFarmacia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.Optional;

public interface TurnoFarmaciaRepository extends JpaRepository<TurnoFarmacia, LocalDate> {
    Optional<TurnoFarmacia> findTopByOrderByFechaDesc();
}