package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record ClasificadoRequest(
        Integer usuarioId,
        @NotBlank(message = "La categoría es obligatoria") String categoriaSlug,
        @NotBlank(message = "El título es obligatorio") String titulo,
        Integer precio,
        @NotBlank(message = "El estado (nuevo/usado) es obligatorio") String estado,
        String barrio,
        String descripcion,
        String whatsapp,
        Boolean activo,
        List<String> fotos
) {}