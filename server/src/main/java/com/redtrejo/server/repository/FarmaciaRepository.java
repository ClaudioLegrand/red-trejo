package com.redtrejo.server.repository;

import com.redtrejo.server.entity.Farmacia;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmaciaRepository extends JpaRepository<Farmacia, Integer> {
}
