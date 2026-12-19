package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;

public record EventoMetricaRequest(
        @NotBlank @Size(max = 40) String tipo,
        @NotBlank @Size(max = 120) String destinoId,
        @NotBlank @Size(max = 80) String origen,
        @Size(max = 12) Map<String, String> metadatos
) {}
