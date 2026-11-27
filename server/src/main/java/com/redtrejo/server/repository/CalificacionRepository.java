package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Calificacion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CalificacionRepository extends JpaRepository<Calificacion, Integer> {
    List<Calificacion> findByProfesionalIdAndEstadoOrderByCreadoEnDesc(Integer profesionalId, String estado);
    void deleteByProfesional_Id(Integer profesionalId);

    List<Calificacion> findAllByOrderByCreadoEnDesc();

    boolean existsByProfesionalIdAndUsuarioId(Integer profesionalId, Integer usuarioId);
}