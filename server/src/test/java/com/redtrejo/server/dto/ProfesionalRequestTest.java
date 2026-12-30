package com.redtrejo.server.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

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

    @Test
    void rechazaPreviewsBlobEnLasFotos() {
        var factory = Validation.buildDefaultValidatorFactory();
        try {
            var validator = factory.getValidator();
            var request = new ProfesionalRequest(
                    "servicios", "Electricista", "3525412233",
                    null, null, null, null, null,
                    null, null, null,
                    List.of("blob:https://red-trejo.vercel.app/preview"),
                    null);

            assertFalse(validator.validate(request).isEmpty());
        } finally {
            factory.close();
        }
    }
}
