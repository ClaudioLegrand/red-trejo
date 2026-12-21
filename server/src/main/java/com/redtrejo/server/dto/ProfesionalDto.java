package com.redtrejo.server.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.LocalDate;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProfesionalDto(
        Integer id,
        String codigoPublico,
        String categoriaSlug,
        String categoria,
        String nombre,
        String telefono,
        String whatsapp,
        String descripcion,
        String direccion,
        String horarios,
        String disponibilidad,
        boolean urgencias24,
        String plan,
        boolean verificado,
        LocalDate premiumHasta,
        double promedio,
        int totalVotos,
        boolean activo,
        String propietario,
        Integer propietarioId,
        boolean cuentaGestionada,
        List<String> fotos,
        List<ResenaDto> comentarios,
        String promocion,
        boolean promoActiva,
        LocalDate promoHasta
) {
    public ProfesionalDto(
            Integer id,
            String codigoPublico,
            String categoriaSlug,
            String categoria,
            String nombre,
            String telefono,
            String whatsapp,
            String descripcion,
            String direccion,
            String horarios,
            String disponibilidad,
            boolean urgencias24,
            String plan,
            boolean verificado,
            double promedio,
            int totalVotos,
            boolean activo,
            String propietario,
            Integer propietarioId,
            boolean cuentaGestionada,
            List<String> fotos,
            List<ResenaDto> comentarios
    ) {
        this(
                id, codigoPublico, categoriaSlug, categoria, nombre, telefono, whatsapp, descripcion,
                direccion, horarios, disponibilidad, urgencias24, plan, verificado,
                null, promedio, totalVotos, activo, propietario, propietarioId,
                cuentaGestionada, fotos, comentarios, null, false, null
        );
    }

    public record ResenaDto(
            Integer id,
            String nombre,
            Integer calificacion,
            String texto,
            String fecha
    ) {}
}