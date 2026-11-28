package com.redtrejo.server.controller;

import com.redtrejo.server.entity.ConfiguracionComercial;
import com.redtrejo.server.service.PlanesService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class PlanesController {

    private final PlanesService planesService;

    public PlanesController(PlanesService planesService) {
        this.planesService = planesService;
    }

    @GetMapping("/api/planes")
    public ConfiguracionComercial obtenerPlanes() {
        return planesService.obtenerConfiguracion();
    }

    @PutMapping("/api/admin/planes")
    public ConfiguracionComercial actualizarPlanes(
            @RequestBody Map<String, Object> body,
            HttpServletRequest request
    ) {
        Object usuarioAutenticado = request.getAttribute("usuarioId");
        Integer administradorId = usuarioAutenticado instanceof Integer valor ? valor : null;
        return planesService.actualizarConfiguracion(body, administradorId);
    }
}