package com.redtrejo.server.controller;

import com.redtrejo.server.dto.EventoMetricaRequest;
import com.redtrejo.server.service.MetricaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.Set;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MetricaController {

    private final MetricaService metricaService;
    private final ObjectMapper objectMapper;
    private final Validator validator;

    public MetricaController(MetricaService metricaService, ObjectMapper objectMapper, Validator validator) {
        this.metricaService = metricaService;
        this.objectMapper = objectMapper;
        this.validator = validator;
    }

    @PostMapping(value = "/metricas/evento", consumes = {
            MediaType.APPLICATION_JSON_VALUE,
            MediaType.TEXT_PLAIN_VALUE
    })
    public ResponseEntity<Map<String, Boolean>> registrarEvento(
            @RequestBody String cuerpo,
            HttpServletRequest request
    ) {
        EventoMetricaRequest evento;
        try {
            evento = objectMapper.readValue(cuerpo, EventoMetricaRequest.class);
        } catch (JacksonException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Evento de métrica inválido", error);
        }

        Set<ConstraintViolation<EventoMetricaRequest>> errores = validator.validate(evento);
        if (!errores.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Evento de métrica inválido");
        }

        boolean registrado = metricaService.registrarEvento(evento, obtenerIpCliente(request));
        return ResponseEntity.status(registrado ? HttpStatus.CREATED : HttpStatus.OK)
                .body(Map.of("registrado", registrado));
    }

    @GetMapping("/admin/metricas/resumen")
    public Map<String, Object> obtenerResumen() {
        return metricaService.obtenerResumen();
    }

    private String obtenerIpCliente(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return forwarded.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}
