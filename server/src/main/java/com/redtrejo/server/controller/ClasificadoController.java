package com.redtrejo.server.controller;

import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoRequest;
import com.redtrejo.server.service.ClasificadoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/clasificados")
public class ClasificadoController {

    private final ClasificadoService clasificadoService;

    public ClasificadoController(ClasificadoService clasificadoService) {
        this.clasificadoService = clasificadoService;
    }

    @GetMapping
    public List<ClasificadoDto> listar() {
        return clasificadoService.listarActivos();
    }

    @GetMapping("/{identificador}")
    public ClasificadoDto obtenerPorIdentificador(@PathVariable String identificador) {
        return clasificadoService.obtenerPorIdentificador(identificador);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClasificadoDto crear(
            @Valid @RequestBody ClasificadoRequest request,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        return clasificadoService.crear(request, usuarioId);
    }

    @PutMapping("/{id}")
    public ClasificadoDto editar(
            @PathVariable Integer id,
            @Valid @RequestBody ClasificadoRequest request,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        return clasificadoService.editar(id, request, usuarioId);
    }

    @PatchMapping("/{id}/activo")
    public Map<String, Object> cambiarActivo(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, Boolean> body,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        Boolean activo = body != null ? body.get("activo") : null;
        return clasificadoService.cambiarActivo(id, activo, usuarioId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(
            @PathVariable Integer id,
            @RequestAttribute("usuarioId") Integer usuarioId
    ) {
        clasificadoService.eliminar(id, usuarioId);
    }
}