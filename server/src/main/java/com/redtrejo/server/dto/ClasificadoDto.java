package com.redtrejo.server.dto;

import java.util.List;

public record ClasificadoDto(
        Integer id,
        String codigoPublico,
        String categoriaSlug,
        String categoria,
        String titulo,
        Integer precio,
        String estado,
        String barrio,
        String descripcion,
        String whatsapp,
        boolean activo,
        String fecha,
        String vendedor,
        Integer vendedorId,
        boolean cuentaGestionada,
        String imagen,
        List<String> fotos,
        List<ClasificadoVarianteDto> variantes
) {}