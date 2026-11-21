package com.redtrejo.server.controller;

import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.service.PuebloService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pueblo")
public class PuebloController {

    private final PuebloService puebloService;

    public PuebloController(PuebloService puebloService) {
        this.puebloService = puebloService;
    }

    @GetMapping
    public PuebloResponse obtener() {
        return puebloService.obtenerDatosPueblo();
    }
}