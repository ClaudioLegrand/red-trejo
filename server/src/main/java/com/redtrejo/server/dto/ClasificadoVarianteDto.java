package com.redtrejo.server.dto;

import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ClasificadoVarianteDto(
        @Size(max = 100, message = "La variante no puede superar los 100 caracteres") String etiqueta,
        @PositiveOrZero(message = "El precio de la variante no puede ser negativo") Integer precio
) {}