package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.entity.Usuario;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProfesionalRepository extends JpaRepository<Profesional, Integer> {

    @Query("""
        SELECT p FROM Profesional p
        JOIN FETCH p.categoria
        LEFT JOIN FETCH p.usuario u
        WHERE p.activo = true AND (u IS NULL OR u.suspendido = false)
        ORDER BY CASE WHEN p.plan = 'premium' THEN 0 ELSE 1 END, p.promedioEstrellas DESC, p.id ASC
    """)
    List<Profesional> findActivosOrdenados();

    @Query("""
        SELECT p FROM Profesional p
        JOIN FETCH p.categoria
        LEFT JOIN FETCH p.usuario
        WHERE p.usuario.id = :usuarioId
        ORDER BY p.id DESC
    """)
    List<Profesional> findByUsuarioIdConRelaciones(@Param("usuarioId") Integer usuarioId);

    @Query("""
        SELECT p FROM Profesional p
        JOIN FETCH p.categoria
        LEFT JOIN FETCH p.usuario
        WHERE p.id = :id
    """)
    Optional<Profesional> findByIdConRelaciones(@Param("id") Integer id);

    @Query("""
        SELECT p FROM Profesional p
        JOIN FETCH p.categoria
        LEFT JOIN FETCH p.usuario
        WHERE p.codigoPublico = :codigoPublico
    """)
    Optional<Profesional> findByCodigoPublicoConRelaciones(@Param("codigoPublico") String codigoPublico);

    boolean existsByCodigoPublico(String codigoPublico);

    @Query("SELECT p FROM Profesional p JOIN FETCH p.categoria LEFT JOIN FETCH p.usuario ORDER BY p.id DESC")
    List<Profesional> findAllConRelaciones();

    long countByCategoria_Id(Integer categoriaId);
    List<Profesional> findAllByCategoria_Id(Integer categoriaId);

    @Modifying
    @Query("UPDATE Profesional p SET p.usuario = :destino WHERE p.usuario.id = :origenId")
    int transferirUsuario(@Param("origenId") Integer origenId, @Param("destino") Usuario destino);

    // En ProfesionalRepository.java
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Profesional p WHERE p.id = :id")
    Optional<Profesional> findByIdConBloqueo(@Param("id") Integer id);
}