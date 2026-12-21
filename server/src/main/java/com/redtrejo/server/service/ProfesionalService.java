package com.redtrejo.server.service;

import com.redtrejo.server.dto.ProfesionalDto;
import com.redtrejo.server.dto.ProfesionalRequest;
import com.redtrejo.server.dto.ResenaRequest;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import com.redtrejo.server.entity.*;
import com.redtrejo.server.repository.*;
import com.redtrejo.server.util.CodigoPublico;
import jakarta.persistence.EntityManager;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProfesionalService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final ProfesionalRepository profesionalRepository;
    private final ProfesionalFotoRepository fotoRepository;
    private final CalificacionRepository calificacionRepository;
    private final CategoriaService categoriaService;
    private final UsuarioRepository usuarioRepository;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher eventPublisher;

    public ProfesionalService(
            ProfesionalRepository profesionalRepository,
            ProfesionalFotoRepository fotoRepository,
            CalificacionRepository calificacionRepository,
            CategoriaService categoriaService,
            UsuarioRepository usuarioRepository,
            EntityManager entityManager,
            ApplicationEventPublisher eventPublisher
    ) {
        this.profesionalRepository = profesionalRepository;
        this.fotoRepository = fotoRepository;
        this.calificacionRepository = calificacionRepository;
        this.categoriaService = categoriaService;
        this.usuarioRepository = usuarioRepository;
        this.entityManager = entityManager;
        this.eventPublisher = eventPublisher;
    }

    @Cacheable("profesionales")
    public List<ProfesionalDto> listarActivos() {
        List<Profesional> lista = profesionalRepository.findActivosOrdenados();

        Map<Integer, List<String>> fotosPorProf = fotoRepository.findAllByOrderByPosicionAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        f -> f.getProfesional().getId(),
                        Collectors.mapping(foto -> foto.getUrl(), Collectors.toList())
                ));

        return lista.stream()
                .map(p -> mapearDto(p, fotosPorProf.getOrDefault(p.getId(), List.of()), null, false))
                .toList();
    }

    public ProfesionalDto obtenerPorId(Integer id) {
        return obtenerPorIdentificador(String.valueOf(id));
    }

    public ProfesionalDto obtenerPorIdentificador(String identificador) {
        Optional<Profesional> resultado = Optional.empty();
        if (identificador != null && identificador.matches("\\d+")) {
            try {
                resultado = profesionalRepository.findByIdConRelaciones(Integer.valueOf(identificador));
            } catch (NumberFormatException ignored) {
                // A numeric identifier outside the integer range cannot match a legacy ID.
            }
        } else if (identificador != null && !identificador.isBlank()) {
            resultado = profesionalRepository.findByCodigoPublicoConRelaciones(identificador);
        }
        Profesional p = resultado.orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));
        Integer id = p.getId();

        List<String> fotos = fotoRepository.findByProfesionalIdOrderByPosicionAsc(id)
                .stream().map(foto -> foto.getUrl()).toList();

        List<ProfesionalDto.ResenaDto> comentarios = calificacionRepository
                .findByProfesionalIdAndEstadoOrderByCreadoEnDesc(id, "aprobada")
                .stream()
                .map(c -> new ProfesionalDto.ResenaDto(
                        c.getId(),
                        c.getNombreAutor(),
                        c.getEstrellas(),
                        c.getComentario(),
                        c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null
                ))
                .toList();

        return mapearDto(p, fotos, comentarios, false);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public ProfesionalDto crear(ProfesionalRequest req, Integer usuarioId) {
        Usuario usuario = obtenerUsuarioAutenticado(usuarioId);

        Categoria cat = categoriaService.obtenerParaPublicacion(
                "servicio", req.categoriaSlug(), req.categoriaNombre(), "Categoría de servicio no válida");

        Profesional p = new Profesional();
        p.setUsuario(usuario);
        p.setCategoria(cat);
        aplicarDatos(p, req);
        p.setCodigoPublico(CodigoPublico.generar(
                p.getNombre(), profesionalRepository::existsByCodigoPublico));

        Profesional guardado = profesionalRepository.saveAndFlush(p);
        entityManager.refresh(guardado);
        int maxFotos = (Boolean.TRUE.equals(usuario.getEsAdmin())
             || "premium".equalsIgnoreCase(guardado.getPlan())
             || Boolean.TRUE.equals(guardado.getVerificado())) ? 6 : 1;
        List<String> fotos = guardarFotos(guardado, req.fotos(), maxFotos);
        publicarCambio();
        return mapearDto(guardado, fotos, null, true);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public ProfesionalDto editar(Integer id, ProfesionalRequest req, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Profesional p = profesionalRepository.findByIdConRelaciones(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));

        verificarPermiso(p, actual);

        Categoria cat = categoriaService.obtenerParaPublicacion(
                "servicio", req.categoriaSlug(), req.categoriaNombre(), "Categoría de servicio no válida");

        p.setCategoria(cat);
        aplicarDatos(p, req);
        if (p.getCodigoPublico() == null || p.getCodigoPublico().isBlank()) {
            p.setCodigoPublico(CodigoPublico.generar(
                    p.getNombre(), profesionalRepository::existsByCodigoPublico));
        }

        Profesional guardado = profesionalRepository.save(p);
        int maxFotos = (Boolean.TRUE.equals(actual.getEsAdmin())
             || "premium".equalsIgnoreCase(guardado.getPlan())
             || Boolean.TRUE.equals(guardado.getVerificado())) ? 6 : 1;
        List<String> fotos = guardarFotos(guardado, req.fotos(), maxFotos);
        publicarCambio();
        return mapearDto(guardado, fotos, null, true);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> cambiarActivo(Integer id, Boolean activo, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Profesional p = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));

        verificarPermiso(p, actual);

        boolean nuevoEstado = activo != null ? activo : !Boolean.TRUE.equals(p.getActivo());
        p.setActivo(nuevoEstado);
        profesionalRepository.save(p);
        publicarCambio();

        return Map.of("id", id, "activo", nuevoEstado);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public void eliminar(Integer id, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Profesional p = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));

        verificarPermiso(p, actual);

        profesionalRepository.delete(p);
        publicarCambio();
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> agregarResena(Integer profesionalId, ResenaRequest req, Integer usuarioId) {
        Usuario usuario = obtenerUsuarioAutenticado(usuarioId);

        Profesional p = profesionalRepository.findByIdConBloqueo(profesionalId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));

        if (p.getUsuario() != null && p.getUsuario().getId().equals(usuario.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No podés calificar tu propio servicio");
        }

        if (calificacionRepository.existsByProfesionalIdAndUsuarioId(profesionalId, usuario.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya dejaste una reseña para este servicio");
        }

        if (req.calificacion() == null || req.calificacion() < 1 || req.calificacion() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La calificación debe estar entre 1 y 5");
        }

        Calificacion c = new Calificacion();
        c.setProfesional(p);
        c.setUsuario(usuario);
        c.setNombreAutor(usuario.getNombre()); // Siempre el nombre verificado de la cuenta
        c.setEstrellas(req.calificacion());
        c.setComentario(req.texto() != null ? req.texto().trim() : "");
        c.setEstado("aprobada");

        Calificacion guardada = calificacionRepository.saveAndFlush(c);

        // Recarga el profesional desde MySQL para leer el promedio actualizado por el trigger
        entityManager.refresh(p);
        publicarCambio();

        return Map.of(
                "id", guardada.getId(),
                "nombre", guardada.getNombreAutor(),
                "promedio", p.getPromedioEstrellas() != null ? p.getPromedioEstrellas().doubleValue() : 0.0,
                "totalVotos", p.getTotalCalificaciones() != null ? p.getTotalCalificaciones() : 0
        );
    }

    private Usuario obtenerUsuarioAutenticado(Integer usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
    }

    private void verificarPermiso(Profesional p, Usuario actual) {
        boolean esDueno = p.getUsuario() != null && p.getUsuario().getId().equals(actual.getId());
        boolean esAdmin = Boolean.TRUE.equals(actual.getEsAdmin());

        if (!esDueno && !esAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tenés permiso para modificar este servicio");
        }
    }

    private void aplicarDatos(Profesional p, ProfesionalRequest req) {
        p.setNombre(req.nombre().trim());
        p.setTelefono(req.telefono().trim());
        p.setWhatsapp(req.whatsapp());
        p.setDescripcion(req.descripcion());
        p.setDireccion(req.direccion());
        p.setHorarios(req.horarios());
        p.setDisponibilidad(req.disponibilidad());
        p.setUrgencias24(Boolean.TRUE.equals(req.urgencias24()));
        p.setInteresPremium(Boolean.TRUE.equals(req.interesPremium()));
        if (req.activo() != null) {
            p.setActivo(req.activo());
        }
    }

    private ProfesionalDto mapearDto(
            Profesional p,
            List<String> fotos,
            List<ProfesionalDto.ResenaDto> comentarios,
            boolean incluirPropietarioId
    ) {
        return new ProfesionalDto(
                p.getId(),
                p.getCodigoPublico(),
                p.getCategoria().getSlug(),
                p.getCategoria().getNombre(),
                p.getNombre(),
                p.getTelefono(),
                p.getWhatsapp(),
                p.getDescripcion(),
                p.getDireccion(),
                p.getHorarios(),
                p.getDisponibilidad(),
                Boolean.TRUE.equals(p.getUrgencias24()),
                p.getPlan(),
                Boolean.TRUE.equals(p.getVerificado()),
                p.getPremiumHasta(),
                p.getPromedioEstrellas() != null ? p.getPromedioEstrellas().doubleValue() : 0.0,
                p.getTotalCalificaciones() != null ? p.getTotalCalificaciones() : 0,
                Boolean.TRUE.equals(p.getActivo()),
                p.getUsuario() != null ? p.getUsuario().getNombre() : null,
                incluirPropietarioId && p.getUsuario() != null ? p.getUsuario().getId() : null,
                p.getUsuario() != null && p.getUsuario().getEmail() != null
                        && p.getUsuario().getEmail().toLowerCase(java.util.Locale.ROOT).endsWith("@redtrejo.local"),
                fotos,
                comentarios,
                p.getPromocion(),
                Boolean.TRUE.equals(p.getPromoActiva()),
                p.getPromoHasta()
        );
    }

    private List<String> guardarFotos(Profesional p, List<String> urls, int maxFotos) {
        if (urls == null) {
            return fotoRepository.findByProfesionalIdOrderByPosicionAsc(p.getId())
                    .stream().map(foto -> foto.getUrl()).toList();
        }
        fotoRepository.deleteByProfesionalId(p.getId());
        fotoRepository.flush();
        List<String> limpias = urls.stream()
                .filter(u -> u != null && !u.isBlank())
                .map(url -> url.trim())
                .filter(u -> u.startsWith("https://"))
                .limit(Math.max(1, maxFotos))
                .toList();
        int pos = 1;
        for (String url : limpias) {
            ProfesionalFoto f = new ProfesionalFoto();
            f.setProfesional(p);
            f.setUrl(url);
            f.setPosicion(pos++);
            fotoRepository.save(f);
        }
        return limpias;
    }

    private void publicarCambio() {
        eventPublisher.publishEvent(new RecursoActualizadoEvent("PROFESIONALES"));
    }
}