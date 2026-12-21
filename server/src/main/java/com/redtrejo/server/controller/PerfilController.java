package com.redtrejo.server.controller;

import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoVarianteDto;
import com.redtrejo.server.dto.ProfesionalDto;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.repository.ClasificadoFotoRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.ClasificadoVarianteRepository;
import com.redtrejo.server.repository.ProfesionalFotoRepository;
import com.redtrejo.server.repository.ProfesionalRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final ProfesionalRepository profesionalRepository;
    private final ProfesionalFotoRepository profesionalFotoRepository;
    private final ClasificadoRepository clasificadoRepository;
    private final ClasificadoFotoRepository clasificadoFotoRepository;
    private final ClasificadoVarianteRepository clasificadoVarianteRepository;

    public PerfilController(
            ProfesionalRepository profesionalRepository,
            ProfesionalFotoRepository profesionalFotoRepository,
            ClasificadoRepository clasificadoRepository,
            ClasificadoFotoRepository clasificadoFotoRepository,
            ClasificadoVarianteRepository clasificadoVarianteRepository
    ) {
        this.profesionalRepository = profesionalRepository;
        this.profesionalFotoRepository = profesionalFotoRepository;
        this.clasificadoRepository = clasificadoRepository;
        this.clasificadoFotoRepository = clasificadoFotoRepository;
        this.clasificadoVarianteRepository = clasificadoVarianteRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Map<String, Object> obtenerPerfil(@RequestAttribute("usuarioId") Integer usuarioId) {
        List<Profesional> profesionales = profesionalRepository.findByUsuarioIdConRelaciones(usuarioId);
        Map<Integer, List<String>> fotosProfesionales = profesionalFotoRepository.findAllByOrderByPosicionAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        foto -> foto.getProfesional().getId(),
                        Collectors.mapping(foto -> foto.getUrl(), Collectors.toList())
                ));
        List<ProfesionalDto> servicios = profesionales.stream()
                .map(profesional -> new ProfesionalDto(
                        profesional.getId(),
                        profesional.getCodigoPublico(),
                        profesional.getCategoria().getSlug(),
                        profesional.getCategoria().getNombre(),
                        profesional.getNombre(),
                        profesional.getTelefono(),
                        profesional.getWhatsapp(),
                        profesional.getDescripcion(),
                        profesional.getDireccion(),
                        profesional.getHorarios(),
                        profesional.getDisponibilidad(),
                        Boolean.TRUE.equals(profesional.getUrgencias24()),
                        profesional.getPlan(),
                        Boolean.TRUE.equals(profesional.getVerificado()),
                        profesional.getPremiumHasta(),
                        profesional.getPromedioEstrellas() != null
                                ? profesional.getPromedioEstrellas().doubleValue() : 0.0,
                        profesional.getTotalCalificaciones() != null ? profesional.getTotalCalificaciones() : 0,
                        Boolean.TRUE.equals(profesional.getActivo()),
                        profesional.getUsuario().getNombre(),
                        profesional.getUsuario().getId(),
                        profesional.getUsuario().getEmail() != null
                                && profesional.getUsuario().getEmail().toLowerCase(java.util.Locale.ROOT).endsWith("@redtrejo.local"),
                        fotosProfesionales.getOrDefault(profesional.getId(), List.of()),
                        List.of(),
                        profesional.getPromocion(),
                        Boolean.TRUE.equals(profesional.getPromoActiva()),
                        profesional.getPromoHasta()
                ))
                .toList();

        List<Clasificado> clasificados = clasificadoRepository.findByUsuarioIdConRelaciones(usuarioId);
        Map<Integer, List<String>> fotosClasificados = clasificadoFotoRepository.findAllByOrderByPosicionAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        foto -> foto.getClasificado().getId(),
                        Collectors.mapping(foto -> foto.getUrl(), Collectors.toList())
                ));
        Map<Integer, List<ClasificadoVarianteDto>> variantesClasificados = clasificadoVarianteRepository.findAllByOrderByOrdenAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        v -> v.getClasificado().getId(),
                        Collectors.mapping(
                                v -> new ClasificadoVarianteDto(v.getEtiqueta(), v.getPrecio()),
                                Collectors.toList()
                        )
                ));

        List<ClasificadoDto> productos = clasificados.stream()
                .map(clasificado -> {
                    List<String> fotos = fotosClasificados.getOrDefault(clasificado.getId(), List.of());
                    return new ClasificadoDto(
                            clasificado.getId(),
                            clasificado.getCodigoPublico(),
                            clasificado.getCategoria().getSlug(),
                            clasificado.getCategoria().getNombre(),
                            clasificado.getTitulo(),
                            clasificado.getPrecio(),
                            clasificado.getEstado(),
                            clasificado.getBarrio(),
                            clasificado.getDescripcion(),
                            clasificado.getWhatsapp(),
                            Boolean.TRUE.equals(clasificado.getActivo()),
                            clasificado.getCreadoEn() != null
                                    ? clasificado.getCreadoEn().format(FECHA_FMT) : null,
                            clasificado.getUsuario().getNombre(),
                            clasificado.getUsuario().getId(),
                            clasificado.getUsuario().getEmail() != null
                                    && clasificado.getUsuario().getEmail().toLowerCase(java.util.Locale.ROOT).endsWith("@redtrejo.local"),
                            fotos.isEmpty() ? null : fotos.get(0),
                            fotos,
                            variantesClasificados.getOrDefault(clasificado.getId(), List.of())
                    );
                })
                .toList();

        return Map.of(
                "servicios", servicios,
                "productos", productos
        );
    }
}
