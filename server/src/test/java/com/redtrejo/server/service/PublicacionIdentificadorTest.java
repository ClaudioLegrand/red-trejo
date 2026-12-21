package com.redtrejo.server.service;

import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.repository.*;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.*;

class PublicacionIdentificadorTest {

    @Test
    void profesionalResuelveCodigoPublicoYIdLegadoSinExponerIdDelPropietario() {
        ProfesionalRepository profesionales = mock(ProfesionalRepository.class);
        ProfesionalFotoRepository fotos = mock(ProfesionalFotoRepository.class);
        CalificacionRepository calificaciones = mock(CalificacionRepository.class);
        Profesional profesional = new Profesional();
        profesional.setId(42);
        profesional.setCodigoPublico("electricista-rio-primero-a1b2c3d4");
        profesional.setNombre("Electricista Río Primero");
        profesional.setCategoria(categoria());
        Usuario propietario = new Usuario();
        propietario.setId(8);
        propietario.setNombre("Propietario");
        profesional.setUsuario(propietario);
        when(profesionales.findByCodigoPublicoConRelaciones(profesional.getCodigoPublico()))
                .thenReturn(Optional.of(profesional));
        when(profesionales.findByIdConRelaciones(42)).thenReturn(Optional.of(profesional));

        ProfesionalService service = new ProfesionalService(
                profesionales, fotos, calificaciones, mock(CategoriaService.class),
                mock(UsuarioRepository.class), mock(EntityManager.class), mock(
                        org.springframework.context.ApplicationEventPublisher.class));

        assertEquals(profesional.getCodigoPublico(),
                service.obtenerPorIdentificador(profesional.getCodigoPublico()).codigoPublico());
        assertEquals(42, service.obtenerPorIdentificador("42").id());
        assertNull(service.obtenerPorIdentificador("42").propietarioId());
    }

    @Test
    void clasificadoResuelveCodigoPublicoYIdLegadoSinExponerIdDelVendedor() {
        ClasificadoRepository clasificados = mock(ClasificadoRepository.class);
        ClasificadoFotoRepository fotos = mock(ClasificadoFotoRepository.class);
        ClasificadoVarianteRepository variantes = mock(ClasificadoVarianteRepository.class);
        Clasificado clasificado = new Clasificado();
        clasificado.setId(73);
        clasificado.setCodigoPublico("bicicleta-rodado-29-a1b2c3d4");
        clasificado.setTitulo("Bicicleta rodado 29");
        clasificado.setActivo(true);
        clasificado.setCategoria(categoria());
        Usuario vendedor = new Usuario();
        vendedor.setId(9);
        vendedor.setNombre("Vendedor");
        vendedor.setSuspendido(false);
        clasificado.setUsuario(vendedor);
        when(clasificados.findByCodigoPublicoConRelaciones(clasificado.getCodigoPublico()))
                .thenReturn(Optional.of(clasificado));
        when(clasificados.findByIdConRelaciones(73)).thenReturn(Optional.of(clasificado));

        ClasificadoService service = new ClasificadoService(
                clasificados, fotos, variantes, mock(CategoriaService.class),
                mock(UsuarioRepository.class), mock(
                        org.springframework.context.ApplicationEventPublisher.class));

        assertEquals(clasificado.getCodigoPublico(),
                service.obtenerPorIdentificador(clasificado.getCodigoPublico()).codigoPublico());
        assertEquals(73, service.obtenerPorIdentificador("73").id());
        assertNull(service.obtenerPorIdentificador("73").vendedorId());
    }

    private Categoria categoria() {
        Categoria categoria = new Categoria();
        categoria.setSlug("servicios");
        categoria.setNombre("Servicios");
        return categoria;
    }
}
