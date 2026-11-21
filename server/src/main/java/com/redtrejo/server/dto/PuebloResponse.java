package com.redtrejo.server.dto;

import com.redtrejo.server.entity.Emergencia;
import com.redtrejo.server.entity.Farmacia;
import java.util.List;

public record PuebloResponse(
        Farmacia farmacia,
        ColectivosDto colectivos,
        List<Emergencia> emergencias
) {
    public record ColectivosDto(
            List<EntradaDto> entrada,
            List<SalidaDto> salida
    ) {}

    public record EntradaDto(Integer id, String hora, String origen, String dias) {}
    public record SalidaDto(Integer id, String hora, String destino, String dias) {}
}