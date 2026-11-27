package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoriaRequest(
        @NotBlank @Size(max = 60) String nombre,
        @NotBlank String contexto,
        @NotBlank @Size(max = 40) String icono,
        Integer posicion
) {}
