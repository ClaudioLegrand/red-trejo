package com.redtrejo.server.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResenaRequest(
        @Size(max = 80, message = "El nombre es demasiado largo")
        String nombre,

        @NotNull(message = "La calificación es obligatoria")
        @Min(value = 1, message = "Mínimo 1 estrella")
        @Max(value = 5, message = "Máximo 5 estrellas")
        Integer calificacion,

        @Size(max = 1000, message = "El comentario no puede superar los 1000 caracteres")
        String texto
) {}