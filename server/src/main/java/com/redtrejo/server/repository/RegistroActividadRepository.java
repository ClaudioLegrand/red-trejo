package com.redtrejo.server.repository;

import com.redtrejo.server.entity.RegistroActividad;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RegistroActividadRepository extends JpaRepository<RegistroActividad, Integer> {
    List<RegistroActividad> findTop50ByOrderByCreadoEnDesc();
}