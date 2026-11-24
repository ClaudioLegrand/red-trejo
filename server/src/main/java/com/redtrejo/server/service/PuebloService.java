package com.redtrejo.server.service;

import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.entity.Colectivo;
import com.redtrejo.server.entity.Farmacia;
import com.redtrejo.server.entity.TurnoFarmacia;
import com.redtrejo.server.repository.ColectivoRepository;
import com.redtrejo.server.repository.EmergenciaRepository;
import com.redtrejo.server.repository.TurnoFarmaciaRepository;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class PuebloService {

    private static final DateTimeFormatter HORA_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final TurnoFarmaciaRepository turnoFarmaciaRepository;
    private final ColectivoRepository colectivoRepository;
    private final EmergenciaRepository emergenciaRepository;

    public PuebloService(
            TurnoFarmaciaRepository turnoFarmaciaRepository,
            ColectivoRepository colectivoRepository,
            EmergenciaRepository emergenciaRepository
    ) {
        this.turnoFarmaciaRepository = turnoFarmaciaRepository;
        this.colectivoRepository = colectivoRepository;
        this.emergenciaRepository = emergenciaRepository;
    }

    @Cacheable("pueblo")
    public PuebloResponse obtenerDatosPueblo() {
        // Busca el turno de hoy; si todavía no se cargó el de hoy, usa el último cargado
        Farmacia farmaciaHoy = turnoFarmaciaRepository.findById(LocalDate.now())
                .or(turnoFarmaciaRepository::findTopByOrderByFechaDesc)
                .map(TurnoFarmacia::getFarmacia)
                .orElse(null);

        List<Colectivo> todos = colectivoRepository.findAllByOrderByHoraAsc();

        List<PuebloResponse.EntradaDto> entradas = todos.stream()
                .filter(c -> "entrada".equals(c.getSentido()))
                .map(c -> new PuebloResponse.EntradaDto(c.getId(), c.getHora().format(HORA_FMT), c.getCiudad(), c.getDias()))
                .toList();

        List<PuebloResponse.SalidaDto> salidas = todos.stream()
                .filter(c -> "salida".equals(c.getSentido()))
                .map(c -> new PuebloResponse.SalidaDto(c.getId(), c.getHora().format(HORA_FMT), c.getCiudad(), c.getDias()))
                .toList();

        return new PuebloResponse(
                farmaciaHoy,
                new PuebloResponse.ColectivosDto(entradas, salidas),
                emergenciaRepository.findAllByOrderByOrdenAscIdAsc()
        );
        }
}