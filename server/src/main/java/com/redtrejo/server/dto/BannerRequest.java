package com.redtrejo.server.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

@JsonIgnoreProperties(ignoreUnknown = true)
public record BannerRequest(
        Integer id,
        String anunciante,
        String titulo,
        String detalle,
        String etiqueta,
        String sub,
        String descripcion,
        String condiciones,
        String whatsapp,
        String imagen,
        Integer clics,
        Boolean activo,
        LocalDate vence,
        @Size(max = 10)
        @Pattern(regexp = "^$|^[1-9]\\d*$", message = "La publicación asociada no es válida")
        String profesionalId,
        @Pattern(regexp = "^(perfil|vitrina)$", message = "El modo de apertura no es válido")
        String modoApertura
) {}
