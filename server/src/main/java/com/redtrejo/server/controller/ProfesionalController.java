package com.redtrejo.server.controller;

import com.redtrejo.server.dto.ProfesionalDto;
import com.redtrejo.server.dto.ProfesionalRequest;
import com.redtrejo.server.dto.ResenaRequest;
import com.redtrejo.server.service.ProfesionalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profesionales")
public class ProfesionalController {

    private final ProfesionalService profesionalService;

    public ProfesionalController(ProfesionalService profesionalService) {
        this.profesionalService = profesionalService;
    }

    @GetMapping
    public List<ProfesionalDto> listar() {
        return profesionalService.listarActivos();
    }

    @GetMapping("/{id}")
    public ProfesionalDto obtenerPorId(@PathVariable Integer id) {
        return profesionalService.obtenerPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProfesionalDto crear(@Valid @RequestBody ProfesionalRequest request) {
        return profesionalService.crear(request);
    }

    @PutMapping("/{id}")
    public ProfesionalDto editar(@PathVariable Integer id, @Valid @RequestBody ProfesionalRequest request) {
        return profesionalService.editar(id, request);
    }

    @PatchMapping("/{id}/activo")
    public Map<String, Object> cambiarActivo(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, Boolean> body
    ) {
        Boolean activo = body != null ? body.get("activo") : null;
        return profesionalService.cambiarActivo(id, activo);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer id) {
        profesionalService.eliminar(id);
    }

    @PostMapping("/{id}/resenas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> agregarResena(
            @PathVariable Integer id,
            @Valid @RequestBody ResenaRequest request
    ) {
        return profesionalService.agregarResena(id, request);
    }
}