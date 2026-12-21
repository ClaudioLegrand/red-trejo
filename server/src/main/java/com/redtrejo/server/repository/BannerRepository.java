package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BannerRepository extends JpaRepository<Banner, Integer> {
    List<Banner> findByActivoTrueAndVenceGreaterThanEqualOrderByPosicionAscIdAsc(LocalDate fecha);

    List<Banner> findAllByOrderByPosicionAscIdAsc();

    @Modifying
    @Query("UPDATE Banner b SET b.clics = b.clics + 1 WHERE b.id = :id AND b.activo = true")
    void incrementarClics(@Param("id") Integer id);
}