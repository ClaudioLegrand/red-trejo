package com.redtrejo.server.dto;

import com.redtrejo.server.entity.Banner;
import java.time.LocalDate;

public record BannerDto(
        Integer id,
        String anunciante,
        String titulo,
        String detalle,
        String etiqueta,
        String sub,
        String descripcion,
        String condiciones,
        String whatsapp,
        String imagen,
        Integer clics,
        Boolean activo,
        LocalDate vence,
        Integer profesionalId,
        String modoApertura,
        Integer posicion
) {
    public static BannerDto desde(Banner banner) {
        return new BannerDto(
                banner.getId(),
                banner.getAnunciante(),
                banner.getTitulo(),
                banner.getDetalle(),
                banner.getEtiqueta(),
                banner.getSub(),
                banner.getDescripcion(),
                banner.getCondiciones(),
                banner.getWhatsapp(),
                banner.getImagen(),
                banner.getClics(),
                banner.getActivo(),
                banner.getVence(),
                banner.getProfesional() != null ? banner.getProfesional().getId() : null,
                banner.getModoApertura(),
                banner.getPosicion()
        );
    }
}
