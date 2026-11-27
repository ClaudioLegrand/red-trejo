package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Calificacion;
import com.redtrejo.server.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CalificacionRepository extends JpaRepository<Calificacion, Integer> {
    List<Calificacion> findByProfesionalIdAndEstadoOrderByCreadoEnDesc(Integer profesionalId, String estado);
    void deleteByProfesional_Id(Integer profesionalId);

    List<Calificacion> findAllByOrderByCreadoEnDesc();

    boolean existsByProfesionalIdAndUsuarioId(Integer profesionalId, Integer usuarioId);

    @Modifying
    @Query("UPDATE Calificacion c SET c.usuario = :destino WHERE c.usuario.id = :origenId")
    int transferirUsuario(@Param("origenId") Integer origenId, @Param("destino") Usuario destino);
}