package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CategoriaRepository extends JpaRepository<Categoria, Integer> {
    List<Categoria> findByActivaTrueOrderByTipoAscOrdenAsc();
    Optional<Categoria> findByTipoAndSlug(String tipo, String slug); // <-- NUEVO
}