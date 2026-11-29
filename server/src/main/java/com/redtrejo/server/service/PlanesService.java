package com.redtrejo.server.service;

import com.redtrejo.server.entity.ConfiguracionComercial;
import com.redtrejo.server.entity.RegistroActividad;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import com.redtrejo.server.repository.ConfiguracionComercialRepository;
import com.redtrejo.server.repository.RegistroActividadRepository;
import com.redtrejo.server.repository.UsuarioRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class PlanesService {

    private final ConfiguracionComercialRepository configuracionRepository;
    private final UsuarioRepository usuarioRepository;
    private final RegistroActividadRepository registroRepository;
    private final ApplicationEventPublisher eventPublisher;

    public PlanesService(
            ConfiguracionComercialRepository configuracionRepository,
            UsuarioRepository usuarioRepository,
            RegistroActividadRepository registroRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.configuracionRepository = configuracionRepository;
        this.usuarioRepository = usuarioRepository;
        this.registroRepository = registroRepository;
        this.eventPublisher = eventPublisher;
    }

    public ConfiguracionComercial obtenerConfiguracion() {
        return configuracionRepository.findById(1).orElseGet(ConfiguracionComercial::new);
    }

    @Transactional
    public ConfiguracionComercial actualizarConfiguracion(Map<String, Object> body, Integer administradorId) {
        validarAdministradorSolicitante(administradorId);
        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan los datos de configuración");
        }

        ConfiguracionComercial config = configuracionRepository.findById(1).orElseGet(() -> {
            ConfiguracionComercial nueva = new ConfiguracionComercial();
            nueva.setId(1);
            return nueva;
        });

        String whatsapp = limpiarDigitos(body.get("whatsappVentas"), 30);
        String precioPremium = limpiarTexto(body.get("precioPremium"), "15000", 30);
        boolean mostrarPremium = leerBooleano(body.get("mostrarPrecioPremium"), true);
        String notaPremium = limpiarTexto(body.get("notaPremium"), "", 255);

        String precioPublicidad = limpiarTexto(body.get("precioPublicidad"), "22000", 30);
        boolean mostrarPublicidad = leerBooleano(body.get("mostrarPrecioPublicidad"), true);
        String notaPublicidad = limpiarTexto(body.get("notaPublicidad"), "", 255);

        boolean mostrarColectivos = leerBooleano(body.get("mostrarColectivos"), true);
        boolean mostrarSos = leerBooleano(body.get("mostrarSos"), true);

        config.setWhatsappVentas(whatsapp);
        config.setPrecioPremium(precioPremium);
        config.setMostrarPrecioPremium(mostrarPremium);
        config.setNotaPremium(notaPremium);
        config.setPrecioPublicidad(precioPublicidad);
        config.setMostrarPrecioPublicidad(mostrarPublicidad);
        config.setNotaPublicidad(notaPublicidad);
        config.setMostrarColectivos(mostrarColectivos);
        config.setMostrarSos(mostrarSos);

        ConfiguracionComercial guardada = configuracionRepository.save(config);
        registroRepository.save(new RegistroActividad("Configuración de planes comerciales actualizada"));
        eventPublisher.publishEvent(new RecursoActualizadoEvent("PLANES"));
        return guardada;
    }

    private void validarAdministradorSolicitante(Integer administradorId) {
        if (administradorId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Falta la sesión del administrador");
        }
        Usuario administrador = usuarioRepository.findById(administradorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Administrador no encontrado"));
        if (!Boolean.TRUE.equals(administrador.getEsAdmin())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Requiere permisos de administrador");
        }
    }

    private String limpiarDigitos(Object valor, int maxLen) {
        if (valor == null) return "";
        String soloNumeros = String.valueOf(valor).replaceAll("[^0-9]", "");
        return soloNumeros.length() > maxLen ? soloNumeros.substring(0, maxLen) : soloNumeros;
    }

    private String limpiarTexto(Object valor, String defecto, int maxLen) {
        if (valor == null) return defecto;
        String texto = String.valueOf(valor).trim();
        if (texto.isEmpty()) return defecto;
        return texto.length() > maxLen ? texto.substring(0, maxLen) : texto;
    }

    private boolean leerBooleano(Object valor, boolean defecto) {
        if (valor == null) return defecto;
        if (valor instanceof Boolean b) return b;
        return Boolean.parseBoolean(String.valueOf(valor));
    }
}