package com.redtrejo.server.repository;

import com.redtrejo.server.entity.ClasificadoVariante;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClasificadoVarianteRepository extends JpaRepository<ClasificadoVariante, Integer> {

    List<ClasificadoVariante> findAllByOrderByOrdenAsc();

    List<ClasificadoVariante> findByClasificadoIdOrderByOrdenAsc(Integer clasificadoId);

    void deleteByClasificadoId(Integer clasificadoId);
}