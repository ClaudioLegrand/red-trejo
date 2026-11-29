package com.redtrejo.server.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record ClasificadoRequest(
        @NotBlank(message = "La categoría es obligatoria") String categoriaSlug,
        @NotBlank(message = "El título es obligatorio") @Size(max = 120) String titulo,
        @PositiveOrZero(message = "El precio no puede ser negativo") Integer precio,
        @NotBlank(message = "El estado es obligatorio") @Pattern(regexp = "nuevo|usado") String estado,
        @Size(max = 80) String barrio,
        @Size(max = 2000) String descripcion,
        @Size(max = 20) String whatsapp,
        Boolean activo,
        @Size(max = 5) List<String> fotos,
        @Size(max = 60) String categoriaNombre,
        @Valid @Size(max = 20) List<ClasificadoVarianteDto> variantes
) {}