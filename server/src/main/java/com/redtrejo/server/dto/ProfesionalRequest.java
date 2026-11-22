package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record ProfesionalRequest(
        Integer usuarioId,
        @NotBlank(message = "La categoría es obligatoria") String categoriaSlug,
        @NotBlank(message = "El nombre es obligatorio") String nombre,
        @NotBlank(message = "El teléfono es obligatorio") String telefono,
        String whatsapp,
        String descripcion,
        String direccion,
        String horarios,
        String disponibilidad,
        Boolean urgencias24,
        Boolean interesPremium,
        Boolean activo,
        List<String> fotos
) {}