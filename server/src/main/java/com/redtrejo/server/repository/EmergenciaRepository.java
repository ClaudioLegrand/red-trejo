package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Emergencia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmergenciaRepository extends JpaRepository<Emergencia, Integer> {
    List<Emergencia> findAllByOrderByOrdenAscIdAsc();
}