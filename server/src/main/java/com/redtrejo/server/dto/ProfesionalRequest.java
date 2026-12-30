package com.redtrejo.server.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

@JsonIgnoreProperties({"promocion", "promoActiva", "promoHasta"})
public record ProfesionalRequest(
        @NotBlank(message = "La categoría es obligatoria")
        @Size(max = 60)
        String categoriaSlug,

        @NotBlank(message = "El nombre es obligatorio")
        @Size(min = 2, max = 120)
        String nombre,

        @NotBlank(message = "El teléfono es obligatorio")
        @Size(min = 6, max = 25)
        String telefono,

        @Size(max = 25)
        String whatsapp,

        @Size(max = 1500)
        String descripcion,

        @Size(max = 120)
        String direccion,

        @Size(max = 255)
        String horarios,

        @Size(max = 1000)
        String disponibilidad,

        Boolean urgencias24,
        Boolean interesPremium,
        Boolean activo,

        @Size(max = 6)
        List<@Size(max = 255) @Pattern(regexp = "^https://.+$", message = "Las fotos deben tener una URL HTTPS") String> fotos,

        @Size(max = 60)
        String categoriaNombre
) {}