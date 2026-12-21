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

    @GetMapping("/{identificador}")
    public ProfesionalDto obtenerPorIdentificador(@PathVariable String identificador) {
        return profesionalService.obtenerPorIdentificador(identificador);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProfesionalDto crear(
            @Valid @RequestBody ProfesionalRequest request,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        return profesionalService.crear(request, usuarioId);
    }

    @PutMapping("/{id}")
    public ProfesionalDto editar(
            @PathVariable Integer id,
            @Valid @RequestBody ProfesionalRequest request,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        return profesionalService.editar(id, request, usuarioId);
    }

    @PatchMapping("/{id}/activo")
    public Map<String, Object> cambiarActivo(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, Boolean> body,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        Boolean activo = body != null ? body.get("activo") : null;
        return profesionalService.cambiarActivo(id, activo, usuarioId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(
            @PathVariable Integer id,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        profesionalService.eliminar(id, usuarioId);
    }

    @PostMapping("/{id}/resenas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> agregarResena(
            @PathVariable Integer id,
            @Valid @RequestBody ResenaRequest request,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        return profesionalService.agregarResena(id, request, usuarioId);
    }
}