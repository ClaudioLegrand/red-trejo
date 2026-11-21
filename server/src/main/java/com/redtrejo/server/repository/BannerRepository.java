package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface BannerRepository extends JpaRepository<Banner, Integer> {
    List<Banner> findByActivoTrueAndVenceGreaterThanEqualOrderByIdAsc(LocalDate fecha);
}