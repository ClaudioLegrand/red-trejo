package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotBlank;

public record ClasificadoRequest(
        Integer usuarioId,
        @NotBlank(message = "La categoría es obligatoria") String categoriaSlug,
        @NotBlank(message = "El título es obligatorio") String titulo,
        Integer precio,
        @NotBlank(message = "El estado (nuevo/usado) es obligatorio") String estado,
        String barrio,
        String descripcion,
        String whatsapp,
        Boolean activo
) {}