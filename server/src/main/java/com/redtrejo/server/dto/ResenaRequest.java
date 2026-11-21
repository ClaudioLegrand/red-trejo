package com.redtrejo.server.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ResenaRequest(
        Integer usuarioId,
        String nombre,
        @NotNull(message = "La calificación es obligatoria")
        @Min(value = 1, message = "Mínimo 1 estrella")
        @Max(value = 5, message = "Máximo 5 estrellas")
        Integer calificacion,
        String texto
) {}