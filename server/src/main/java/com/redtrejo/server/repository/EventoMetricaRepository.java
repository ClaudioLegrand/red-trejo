package com.redtrejo.server.repository;

import com.redtrejo.server.entity.EventoMetrica;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface EventoMetricaRepository extends JpaRepository<EventoMetrica, Long> {

    long countByTipo(String tipo);

    @Query("SELECT e.origen, COUNT(e) FROM EventoMetrica e WHERE e.tipo = :tipo GROUP BY e.origen ORDER BY COUNT(e) DESC")
    List<Object[]> contarPorOrigen(@Param("tipo") String tipo);

    @Query("SELECT e.destinoId, COUNT(e) FROM EventoMetrica e WHERE e.tipo = :tipo GROUP BY e.destinoId ORDER BY COUNT(e) DESC")
    List<Object[]> contarPorDestino(@Param("tipo") String tipo, Pageable pageable);

    @Query("""
            SELECT e.destinoId, e.origen, COUNT(e)
            FROM EventoMetrica e
            WHERE e.tipo = :tipo
            GROUP BY e.destinoId, e.origen
            ORDER BY COUNT(e) DESC
            """)
    List<Object[]> contarPorDestinoYOrigen(@Param("tipo") String tipo);
}
