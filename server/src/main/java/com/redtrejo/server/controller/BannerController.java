package com.redtrejo.server.controller;

import com.redtrejo.server.dto.BannerDto;
import com.redtrejo.server.service.BannerService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/banners")
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    @GetMapping
    public List<BannerDto> listarVigentes() {
        return bannerService.obtenerVigentes();
    }

    @PostMapping("/{id}/clic")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarClic(@PathVariable Integer id) {
        bannerService.registrarClic(id);
    }
}