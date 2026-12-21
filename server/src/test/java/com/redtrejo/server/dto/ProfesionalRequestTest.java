package com.redtrejo.server.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ProfesionalRequestTest {

    @Test
    void ignoraCamposDePromocionEnSolicitudesDePerfil() throws Exception {
        String json = """
                {
                  "categoriaSlug": "servicios",
                  "nombre": "Electricista",
                  "telefono": "3525412233",
                  "promocion": ["valor invalido"],
                  "promoActiva": {"valor": true},
                  "promoHasta": {"fecha": "no válida"}
                }
                """;

        ProfesionalRequest request = new ObjectMapper().readValue(json, ProfesionalRequest.class);

        assertEquals("Electricista", request.nombre());
    }
}
