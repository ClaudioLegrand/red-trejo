package com.redtrejo.server.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProfesionalDto(
        Integer id,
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
    public record ResenaDto(
            Integer id,
            String nombre,
            Integer calificacion,
            String texto,
            String fecha
    ) {}
}