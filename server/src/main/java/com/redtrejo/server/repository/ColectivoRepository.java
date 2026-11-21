package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Colectivo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ColectivoRepository extends JpaRepository<Colectivo, Integer> {
    List<Colectivo> findAllByOrderByHoraAsc();
}