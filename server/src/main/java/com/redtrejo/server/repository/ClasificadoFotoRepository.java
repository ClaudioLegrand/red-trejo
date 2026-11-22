package com.redtrejo.server.repository;

import com.redtrejo.server.entity.ClasificadoFoto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClasificadoFotoRepository extends JpaRepository<ClasificadoFoto, Integer> {
    List<ClasificadoFoto> findAllByOrderByPosicionAsc();
    List<ClasificadoFoto> findByClasificadoIdOrderByPosicionAsc(Integer clasificadoId);
    void deleteByClasificadoId(Integer clasificadoId);
}