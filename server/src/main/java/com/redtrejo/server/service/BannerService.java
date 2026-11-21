package com.redtrejo.server.service;

import com.redtrejo.server.entity.Banner;
import com.redtrejo.server.repository.BannerRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;

@Service
public class BannerService {

    private final BannerRepository bannerRepository;

    public BannerService(BannerRepository bannerRepository) {
        this.bannerRepository = bannerRepository;
    }

    public List<Banner> obtenerVigentes() {
        return bannerRepository.findByActivoTrueAndVenceGreaterThanEqualOrderByIdAsc(LocalDate.now());
    }
}