package com.redtrejo.server.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "configuracion_comercial")
@Getter @Setter 
@NoArgsConstructor 
public class ConfiguracionComercial {

    @Id
    private Integer id = 1;

    @Column(name = "whatsapp_ventas", length = 30, nullable = false)
    private String whatsappVentas = "";

    @Column(name = "precio_premium", length = 30, nullable = false)
    private String precioPremium = "15000";

    @Column(name = "mostrar_precio_premium", nullable = false)
    private Boolean mostrarPrecioPremium = true;

    @Column(name = "nota_premium", length = 255, nullable = false)
    private String notaPremium = "";

    @Column(name = "precio_publicidad", length = 30, nullable = false)
    private String precioPublicidad = "22000";

    @Column(name = "mostrar_precio_publicidad", nullable = false)
    private Boolean mostrarPrecioPublicidad = true;

    @Column(name = "nota_publicidad", length = 255, nullable = false)
    private String notaPublicidad = "";

    @Column(name = "mostrar_colectivos", nullable = false)
    private Boolean mostrarColectivos = true;

    @Column(name = "mostrar_sos", nullable = false)
    private Boolean mostrarSos = true;

}