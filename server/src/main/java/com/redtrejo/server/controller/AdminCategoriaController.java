package com.redtrejo.server.controller;

import com.redtrejo.server.dto.CategoriaDto;
import com.redtrejo.server.dto.CategoriaContenidoDto;
import com.redtrejo.server.dto.CategoriaContenidoEditarRequest;
import com.redtrejo.server.dto.CategoriaContenidoMoverRequest;
import com.redtrejo.server.dto.CategoriaReordenRequest;
import com.redtrejo.server.dto.CategoriaRequest;
import com.redtrejo.server.dto.SubcategoriaConvertirRequest;
import com.redtrejo.server.dto.SubcategoriaRenombrarRequest;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.repository.UsuarioRepository;
import com.redtrejo.server.service.CategoriaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/categorias")
public class AdminCategoriaController {

    private final CategoriaService categoriaService;
    private final UsuarioRepository usuarioRepository;

    public AdminCategoriaController(CategoriaService categoriaService, UsuarioRepository usuarioRepository) {
        this.categoriaService = categoriaService;
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public List<CategoriaDto> listar(HttpServletRequest request) {
        validarAdmin(request);
        return categoriaService.obtenerTodasAdmin();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public List<CategoriaDto> crear(@Valid @RequestBody CategoriaRequest request, HttpServletRequest servletRequest) {
        validarAdmin(servletRequest);
        return categoriaService.crear(request);
    }

    @PutMapping("/{id}")
    public List<CategoriaDto> editar(
            @PathVariable Integer id,
            @Valid @RequestBody CategoriaRequest request,
            HttpServletRequest servletRequest
    ) {
        validarAdmin(servletRequest);
        return categoriaService.editar(id, request);
    }

    @PatchMapping("/reordenar")
    public List<CategoriaDto> reordenar(
            @RequestBody CategoriaReordenRequest request,
            HttpServletRequest servletRequest
    ) {
        validarAdmin(servletRequest);
        return categoriaService.reordenar(request == null ? null : request.contexto(),
                request == null ? null : request.ids());
    }

    @DeleteMapping("/{id}")
    public List<CategoriaDto> eliminar(
            @PathVariable Integer id,
            @RequestParam(required = false) Integer destinoId,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.eliminar(id, destinoId);
    }

    @PatchMapping("/{id}/subcategorias/renombrar")
    public List<CategoriaDto> renombrarSubcategoria(
            @PathVariable Integer id,
            @RequestBody SubcategoriaRenombrarRequest body,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.renombrarSubcategoria(
                id,
                body == null ? null : body.nombreActual(),
                body == null ? null : body.nombreNuevo()
        );
    }

    @PostMapping("/{id}/subcategorias/convertir")
    public List<CategoriaDto> convertirSubcategoria(
            @PathVariable Integer id,
            @RequestBody SubcategoriaConvertirRequest body,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.convertirSubcategoria(
                id,
                body == null ? null : body.nombre(),
                body == null ? null : body.icono()
        );
    }

    @DeleteMapping("/{id}/subcategorias")
    public List<CategoriaDto> quitarSubcategoria(
            @PathVariable Integer id,
            @RequestParam String nombre,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.quitarSubcategoria(id, nombre);
    }

    @GetMapping("/{id}/contenido")
    public List<CategoriaContenidoDto> obtenerContenido(
            @PathVariable Integer id,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.obtenerContenido(id);
    }

    @PatchMapping("/{id}/contenido/{tipo}/{publicacionId}")
    public List<CategoriaDto> editarContenido(
            @PathVariable Integer id,
            @PathVariable String tipo,
            @PathVariable Integer publicacionId,
            @RequestBody CategoriaContenidoEditarRequest body,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.editarContenido(
                id,
                tipo,
                publicacionId,
                body == null ? null : body.titulo(),
                body == null ? null : body.subcategoria()
        );
    }

    @PatchMapping("/{id}/contenido/{tipo}/{publicacionId}/mover")
    public List<CategoriaDto> moverContenido(
            @PathVariable Integer id,
            @PathVariable String tipo,
            @PathVariable Integer publicacionId,
            @RequestBody CategoriaContenidoMoverRequest body,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.moverContenido(
                id,
                tipo,
                publicacionId,
                body == null ? null : body.destinoId(),
                body == null ? null : body.destinoNombre(),
                body == null ? null : body.icono()
        );
    }

    @DeleteMapping("/{id}/contenido/{tipo}/{publicacionId}")
    public List<CategoriaDto> eliminarContenido(
            @PathVariable Integer id,
            @PathVariable String tipo,
            @PathVariable Integer publicacionId,
            HttpServletRequest request
    ) {
        validarAdmin(request);
        return categoriaService.eliminarContenido(id, tipo, publicacionId);
    }

    private void validarAdmin(HttpServletRequest request) {
        Object usuarioId = request.getAttribute("usuarioId");
        boolean esAdmin = usuarioId instanceof Integer id && usuarioRepository.findById(id)
                .map(Usuario::getEsAdmin)
                .orElse(false);
        if (!esAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Requiere permisos de administrador.");
        }
    }
}
