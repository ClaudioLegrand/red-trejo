package com.redtrejo.server.repository;

import com.redtrejo.server.entity.ProfesionalFoto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProfesionalFotoRepository extends JpaRepository<ProfesionalFoto, Integer> {
    List<ProfesionalFoto> findAllByOrderByPosicionAsc();
    List<ProfesionalFoto> findByProfesionalIdOrderByPosicionAsc(Integer profesionalId);
    void deleteByProfesionalId(Integer profesionalId);
}