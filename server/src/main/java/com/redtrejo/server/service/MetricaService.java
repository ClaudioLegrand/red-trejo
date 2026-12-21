package com.redtrejo.server.service;

import com.redtrejo.server.dto.EventoMetricaRequest;
import com.redtrejo.server.entity.Banner;
import com.redtrejo.server.entity.EventoMetrica;
import com.redtrejo.server.repository.BannerRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.EventoMetricaRepository;
import com.redtrejo.server.repository.ProfesionalRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MetricaService {

    private static final Logger log = LoggerFactory.getLogger(MetricaService.class);
    private static final String TIPO_WHATSAPP_CLICK = "whatsapp_click";
    private static final long VENTANA_ANTI_REBOTE_MS = 5_000L;
    private static final int MAX_EVENTOS_RECIENTES = 5_000;

    private final EventoMetricaRepository eventoRepository;
    private final ProfesionalRepository profesionalRepository;
    private final ClasificadoRepository clasificadoRepository;
    private final BannerRepository bannerRepository;
    private final Environment environment;
    private final Map<String, Long> eventosRecientes = new LinkedHashMap<>();

    public MetricaService(
            EventoMetricaRepository eventoRepository,
            ProfesionalRepository profesionalRepository,
            ClasificadoRepository clasificadoRepository,
            BannerRepository bannerRepository,
            Environment environment
    ) {
        this.eventoRepository = eventoRepository;
        this.profesionalRepository = profesionalRepository;
        this.clasificadoRepository = clasificadoRepository;
        this.bannerRepository = bannerRepository;
        this.environment = environment;
    }

    @Transactional
    public boolean registrarEvento(EventoMetricaRequest request, String ip) {
        if (!TIPO_WHATSAPP_CLICK.equals(request.tipo())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de métrica no permitido");
        }

        String destinoId = request.destinoId().trim();
        String origen = request.origen().trim();
        String metadatos = serializarMetadatos(request.metadatos());
        Long reserva = reservarEvento(ip, origen, destinoId);
        if (reserva == null) return false;

        try {
            eventoRepository.save(new EventoMetrica(TIPO_WHATSAPP_CLICK, destinoId, origen, metadatos));
            return true;
        } catch (RuntimeException error) {
            liberarReserva(ip, origen, destinoId, reserva);
            throw error;
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerResumen() {
        List<Map<String, Object>> porOrigen = eventoRepository.contarPorOrigen(TIPO_WHATSAPP_CLICK)
                .stream()
                .map(fila -> Map.<String, Object>of(
                        "origen", fila[0],
                        "total", ((Number) fila[1]).longValue()))
                .toList();
        List<Map<String, Object>> topDestinos = eventoRepository
                .contarPorDestino(TIPO_WHATSAPP_CLICK, PageRequest.of(0, 10))
                .stream()
                .map(fila -> Map.<String, Object>of(
                        "destinoId", fila[0],
                        "total", ((Number) fila[1]).longValue()))
                .toList();
        List<Map<String, Object>> porDestino = eventoRepository.contarPorDestinoYOrigen(TIPO_WHATSAPP_CLICK)
                .stream()
                .map(fila -> {
                    String destinoId = (String) fila[0];
                    String origen = (String) fila[1];
                    return Map.<String, Object>of(
                            "destinoId", destinoId,
                            "origen", origen,
                            "total", ((Number) fila[2]).longValue(),
                            "nombre", resolverNombreDestino(destinoId, origen));
                })
                .toList();

        return Map.of(
                "totalWhatsappClicks", eventoRepository.countByTipo(TIPO_WHATSAPP_CLICK),
                "porOrigen", porOrigen,
                "topDestinos", topDestinos,
                "porDestino", porDestino);
    }

    private String resolverNombreDestino(String destinoId, String origen) {
        String etiquetaGeneral = switch (destinoId) {
            case "plan_profesional", "plan_premium" -> "Planes · Plan Profesional";
            case "plan_publicidad" -> "Planes · Publicidad";
            default -> null;
        };
        if (etiquetaGeneral != null) return etiquetaGeneral;

        Integer id;
        try {
            id = Integer.valueOf(destinoId);
        } catch (NumberFormatException error) {
            return destinoId == null || destinoId.isBlank() ? "Destino general" : destinoId;
        }

        String nombre = switch (origen) {
            case "tarjeta_profesional", "detalle_profesional", "perfil_renovacion",
                    "perfil_destacar", "formulario_renovacion" ->
                    profesionalRepository.findById(id).map(profesional -> {
                        if (profesional == null) throw new NullPointerException();
                        return profesional.getNombre();
                    }).orElse(null);
            case "detalle_clasificado" ->
                    clasificadoRepository.findById(id).map(clasificado -> {
                        if (clasificado == null) throw new NullPointerException();
                        return clasificado.getTitulo();
                    }).orElse(null);
            case "detalle_publicidad" ->
                    bannerRepository.findById(id).map(this::nombreBanner).orElse(null);
            default -> null;
        };
        return nombre == null || nombre.isBlank() ? "ID #" + destinoId + " (eliminado)" : nombre;
    }

    private String nombreBanner(Banner banner) {
        if (banner.getTitulo() != null && !banner.getTitulo().isBlank()) return banner.getTitulo();
        if (banner.getAnunciante() != null && !banner.getAnunciante().isBlank()) return banner.getAnunciante();
        return null;
    }

    private String serializarMetadatos(Map<String, String> metadatos) {
        if (metadatos == null || metadatos.isEmpty()) return null;
        for (Map.Entry<String, String> entrada : metadatos.entrySet()) {
            if (entrada.getKey() == null || entrada.getKey().length() > 80
                    || entrada.getValue() == null || entrada.getValue().length() > 256) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Metadatos fuera de los límites permitidos");
            }
        }

        StringBuilder serializado = new StringBuilder("{");
        for (Map.Entry<String, String> entrada : metadatos.entrySet()) {
            if (serializado.length() > 1) serializado.append(',');
            serializado.append('"').append(escaparJson(entrada.getKey())).append("\":\"")
                    .append(escaparJson(entrada.getValue())).append('"');
            if (serializado.length() > 2_000) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Metadatos demasiado extensos");
            }
        }
        return serializado.append('}').toString();
    }

    private String escaparJson(String valor) {
        StringBuilder resultado = new StringBuilder();
        for (int indice = 0; indice < valor.length(); indice++) {
            char caracter = valor.charAt(indice);
            switch (caracter) {
                case '"' -> resultado.append("\\\"");
                case '\\' -> resultado.append("\\\\");
                case '\b' -> resultado.append("\\b");
                case '\f' -> resultado.append("\\f");
                case '\n' -> resultado.append("\\n");
                case '\r' -> resultado.append("\\r");
                case '\t' -> resultado.append("\\t");
                default -> {
                    if (caracter < 0x20) {
                        resultado.append(String.format("\\u%04x", (int) caracter));
                    } else {
                        resultado.append(caracter);
                    }
                }
            }
        }
        return resultado.toString();
    }

    private synchronized Long reservarEvento(String ip, String origen, String destinoId) {
        long ahora = System.currentTimeMillis();
        eventosRecientes.entrySet().removeIf(entrada -> ahora - entrada.getValue() > VENTANA_ANTI_REBOTE_MS);

        String clave = ip + "|" + origen + "|" + destinoId;
        Long anterior = eventosRecientes.get(clave);
        if (anterior != null && ahora - anterior <= VENTANA_ANTI_REBOTE_MS) {
            if (environment.acceptsProfiles(Profiles.of("local", "dev"))) {
                log.debug("Evento WhatsApp duplicado dentro de la ventana anti-rebote (origen={}, destino={})",
                        origen, destinoId);
            }
            return null;
        }

        eventosRecientes.put(clave, ahora);
        while (eventosRecientes.size() > MAX_EVENTOS_RECIENTES) {
            String masAntiguo = eventosRecientes.keySet().iterator().next();
            eventosRecientes.remove(masAntiguo);
        }
        return ahora;
    }

    private synchronized void liberarReserva(String ip, String origen, String destinoId, Long reserva) {
        String clave = ip + "|" + origen + "|" + destinoId;
        if (reserva.equals(eventosRecientes.get(clave))) eventosRecientes.remove(clave);
    }
}
