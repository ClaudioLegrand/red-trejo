package com.redtrejo.server.service;

import com.redtrejo.server.dto.BannerDto;
import com.redtrejo.server.repository.BannerRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class BannerService {

    private final BannerRepository bannerRepository;

    public BannerService(BannerRepository bannerRepository) {
        this.bannerRepository = bannerRepository;
    }

    @Cacheable("banners")
    @Transactional(readOnly = true)
    public List<BannerDto> obtenerVigentes() {
        return bannerRepository.findByActivoTrueAndVenceGreaterThanEqualOrderByPosicionAscIdAsc(
                LocalDate.now(java.time.ZoneId.of("America/Argentina/Cordoba"))
        ).stream().map(BannerDto::desde).toList();
    }

    @Transactional
    public void registrarClic(Integer id) {
        bannerRepository.incrementarClics(id);
    }
}