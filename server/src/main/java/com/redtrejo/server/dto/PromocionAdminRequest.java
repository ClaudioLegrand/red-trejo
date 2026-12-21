package com.redtrejo.server.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record PromocionAdminRequest(
        @Size(max = 250)
        String promocion,
        @NotNull
        Boolean promoActiva,
        LocalDate promoHasta
) {}
