package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ClasificadoRepository extends JpaRepository<Clasificado, Integer> {

    @Query("""
        SELECT c FROM Clasificado c
        JOIN FETCH c.categoria
        JOIN FETCH c.usuario u
        WHERE c.activo = true AND u.suspendido = false
        ORDER BY c.creadoEn DESC, c.id DESC
    """)
    List<Clasificado> findActivosOrdenados();

    @Query("""
        SELECT c FROM Clasificado c
        JOIN FETCH c.categoria
        JOIN FETCH c.usuario
        WHERE c.usuario.id = :usuarioId
        ORDER BY c.id DESC
    """)
    List<Clasificado> findByUsuarioIdConRelaciones(@Param("usuarioId") Integer usuarioId);

    @Query("""
        SELECT c FROM Clasificado c
        JOIN FETCH c.categoria
        JOIN FETCH c.usuario
        WHERE c.id = :id
    """)
    Optional<Clasificado> findByIdConRelaciones(@Param("id") Integer id);

    @Query("""
        SELECT c FROM Clasificado c
        JOIN FETCH c.categoria
        JOIN FETCH c.usuario
        WHERE c.codigoPublico = :codigoPublico
    """)
    Optional<Clasificado> findByCodigoPublicoConRelaciones(@Param("codigoPublico") String codigoPublico);

    boolean existsByCodigoPublico(String codigoPublico);

    @Query("SELECT c FROM Clasificado c JOIN FETCH c.categoria JOIN FETCH c.usuario ORDER BY c.id DESC")
    List<Clasificado> findAllConRelaciones();

    long countByCategoria_Id(Integer categoriaId);
    List<Clasificado> findAllByCategoria_Id(Integer categoriaId);

    @Modifying
    @Query("UPDATE Clasificado c SET c.usuario = :destino WHERE c.usuario.id = :origenId")
    int transferirUsuario(@Param("origenId") Integer origenId, @Param("destino") Usuario destino);
}