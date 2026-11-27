package com.redtrejo.server.dto;

public record CategoriaContenidoDto(
        Integer id,
        String tipo,
        String titulo,
        String subcategoria,
        String estado,
        String condicion
) {}
