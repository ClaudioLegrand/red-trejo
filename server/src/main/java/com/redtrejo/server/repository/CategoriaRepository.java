package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CategoriaRepository extends JpaRepository<Categoria, Integer> {
    @Query("SELECT c FROM Categoria c WHERE c.activa = true "
            + "ORDER BY c.tipo ASC, CASE WHEN c.orden IS NULL THEN 1 ELSE 0 END, c.orden ASC, c.id ASC")
    List<Categoria> findByActivaTrueOrderByTipoAscOrdenAsc();

    @Query("SELECT c FROM Categoria c "
            + "ORDER BY c.tipo ASC, CASE WHEN c.orden IS NULL THEN 1 ELSE 0 END, c.orden ASC, c.id ASC")
    List<Categoria> findAllByOrderByTipoAscOrdenAsc();

    @Query("SELECT c FROM Categoria c WHERE c.tipo = :tipo "
            + "ORDER BY CASE WHEN c.orden IS NULL THEN 1 ELSE 0 END, c.orden ASC, c.id ASC")
    List<Categoria> findAllByTipoOrderByOrdenAsc(@Param("tipo") String tipo);

    Optional<Categoria> findByTipoAndSlug(String tipo, String slug); // <-- NUEVO
}