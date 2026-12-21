package com.redtrejo.server.dto;

import java.time.LocalDate;

public record PromocionAdminResponse(
        Integer id,
        String promocion,
        boolean promoActiva,
        LocalDate promoHasta
) {}
