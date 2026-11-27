package com.redtrejo.server.dto;

import java.util.List;

public record CategoriaDto(
        Integer id,
        String nombre,
        String contexto,
        String icono,
        Integer posicion,
        long cantidadServicios,
        long cantidadProductos,
        String slug,
        String grupo,
        String claves,
        boolean activa,
        List<SubcategoriaDto> subcategorias
) {}
