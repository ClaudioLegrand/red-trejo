package com.redtrejo.server.service;

import com.redtrejo.server.dto.EventoMetricaRequest;
import com.redtrejo.server.entity.Banner;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.EventoMetrica;
import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.repository.BannerRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.EventoMetricaRepository;
import com.redtrejo.server.repository.ProfesionalRepository;
import org.junit.jupiter.api.Test;
import org.springframework.core.env.Environment;
import org.springframework.data.domain.Pageable;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class MetricaServiceTest {

    @Test
    void registraUnaSolaVezElMismoDestinoYOrigenEnLaVentanaAntiRebote() {
        EventoMetricaRepository repository = mock(EventoMetricaRepository.class);
        MetricaService service = crearServicio(repository);
        EventoMetricaRequest evento = new EventoMetricaRequest(
                "whatsapp_click", "42", "tarjeta_profesional", Map.of("mensaje", "hola"));

        assertTrue(service.registrarEvento(evento, "127.0.0.1"));
        assertFalse(service.registrarEvento(evento, "127.0.0.1"));

        verify(repository, times(1)).save(any(EventoMetrica.class));
    }

    @Test
    void rechazaTiposDeEventoNoPermitidos() {
        EventoMetricaRepository repository = mock(EventoMetricaRepository.class);
        MetricaService service = crearServicio(repository);
        EventoMetricaRequest evento = new EventoMetricaRequest("otro", "42", "origen", null);

        assertThrows(ResponseStatusException.class, () -> service.registrarEvento(evento, "127.0.0.1"));

        verifyNoInteractions(repository);
    }

    @Test
    void resumenIncluyeNombresRealesFallbackYDestinosGeneralesOrdenadosPorClics() {
        EventoMetricaRepository eventos = mock(EventoMetricaRepository.class);
        ProfesionalRepository profesionales = mock(ProfesionalRepository.class);
        ClasificadoRepository clasificados = mock(ClasificadoRepository.class);
        BannerRepository banners = mock(BannerRepository.class);
        MetricaService service = new MetricaService(
                eventos, profesionales, clasificados, banners, mock(Environment.class));

        Profesional profesional = new Profesional();
        profesional.setNombre("Electricista Trejo");
        Clasificado clasificado = new Clasificado();
        clasificado.setTitulo("Bicicleta rodado 29");
        Banner banner = new Banner();
        banner.setTitulo("Promo ferretería");
        when(profesionales.findById(11)).thenReturn(Optional.of(profesional));
        when(clasificados.findById(21)).thenReturn(Optional.of(clasificado));
        when(banners.findById(31)).thenReturn(Optional.of(banner));

        when(eventos.contarPorOrigen("whatsapp_click")).thenReturn(List.of());
        when(eventos.contarPorDestino(anyString(), any(Pageable.class))).thenReturn(List.of());
        when(eventos.contarPorDestinoYOrigen("whatsapp_click")).thenReturn(List.of(
                new Object[] { "11", "tarjeta_profesional", 10L },
                new Object[] { "21", "detalle_clasificado", 8L },
                new Object[] { "31", "detalle_publicidad", 7L },
                new Object[] { "99", "detalle_profesional", 5L },
                new Object[] { "plan_publicidad", "modal_planes_publicidad", 3L }
        ));
        when(eventos.countByTipo("whatsapp_click")).thenReturn(33L);

        Map<String, Object> resumen = service.obtenerResumen();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> porDestino = (List<Map<String, Object>>) resumen.get("porDestino");

        assertEquals(5, porDestino.size());
        assertEquals("Electricista Trejo", porDestino.get(0).get("nombre"));
        assertEquals("tarjeta_profesional", porDestino.get(0).get("origen"));
        assertEquals(10L, porDestino.get(0).get("total"));
        assertEquals("Bicicleta rodado 29", porDestino.get(1).get("nombre"));
        assertEquals("Promo ferretería", porDestino.get(2).get("nombre"));
        assertEquals("ID #99 (eliminado)", porDestino.get(3).get("nombre"));
        assertEquals("Planes · Publicidad", porDestino.get(4).get("nombre"));
        assertEquals(33L, resumen.get("totalWhatsappClicks"));
    }

    private MetricaService crearServicio(EventoMetricaRepository repository) {
        return new MetricaService(
                repository,
                mock(ProfesionalRepository.class),
                mock(ClasificadoRepository.class),
                mock(BannerRepository.class),
                mock(Environment.class));
    }
}
