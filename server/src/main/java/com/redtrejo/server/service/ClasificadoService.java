package com.redtrejo.server.service;

import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoRequest;
import com.redtrejo.server.dto.ClasificadoVarianteDto;
import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.ClasificadoFoto;
import com.redtrejo.server.entity.ClasificadoVariante;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import com.redtrejo.server.repository.ClasificadoFotoRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.ClasificadoVarianteRepository;
import com.redtrejo.server.repository.UsuarioRepository;
import com.redtrejo.server.util.CodigoPublico;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ClasificadoService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final ClasificadoRepository clasificadoRepository;
    private final ClasificadoFotoRepository fotoRepository;
    private final ClasificadoVarianteRepository varianteRepository;
    private final CategoriaService categoriaService;
    private final UsuarioRepository usuarioRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ClasificadoService(
            ClasificadoRepository clasificadoRepository,
            ClasificadoFotoRepository fotoRepository,
            ClasificadoVarianteRepository varianteRepository,
            CategoriaService categoriaService,
            UsuarioRepository usuarioRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.clasificadoRepository = clasificadoRepository;
        this.fotoRepository = fotoRepository;
        this.varianteRepository = varianteRepository;
        this.categoriaService = categoriaService;
        this.usuarioRepository = usuarioRepository;
        this.eventPublisher = eventPublisher;
    }

    @Cacheable("clasificados")
    public List<ClasificadoDto> listarActivos() {
        List<Clasificado> lista = clasificadoRepository.findActivosOrdenados();

        Map<Integer, List<String>> fotosPorClas = fotoRepository.findAllByOrderByPosicionAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        f -> f.getClasificado().getId(),
                        Collectors.mapping(foto -> foto.getUrl(), Collectors.toList())
                ));

        Map<Integer, List<ClasificadoVarianteDto>> variantesPorClas = varianteRepository.findAllByOrderByOrdenAsc()
                .stream()
                .collect(Collectors.groupingBy(
                        v -> v.getClasificado().getId(),
                        Collectors.mapping(
                                v -> new ClasificadoVarianteDto(v.getEtiqueta(), v.getPrecio()),
                                Collectors.toList()
                        )
                ));

        return lista.stream()
                .map(c -> mapearDto(
                        c,
                        fotosPorClas.getOrDefault(c.getId(), List.of()),
                        variantesPorClas.getOrDefault(c.getId(), List.of()),
                        false
                ))
                .toList();
    }

    public ClasificadoDto obtenerPorIdentificador(String identificador) {
        Optional<Clasificado> resultado = Optional.empty();
        if (identificador != null && identificador.matches("\\d+")) {
            try {
                resultado = clasificadoRepository.findByIdConRelaciones(Integer.valueOf(identificador));
            } catch (NumberFormatException ignored) {
                // A numeric identifier outside the integer range cannot match a legacy ID.
            }
        } else if (identificador != null && !identificador.isBlank()) {
            resultado = clasificadoRepository.findByCodigoPublicoConRelaciones(identificador);
        }

        Clasificado clasificado = resultado
                .filter(c -> Boolean.TRUE.equals(c.getActivo()))
                .filter(c -> !Boolean.TRUE.equals(c.getUsuario().getSuspendido()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Publicación no encontrada"));
        Integer id = clasificado.getId();
        List<String> fotos = fotoRepository.findByClasificadoIdOrderByPosicionAsc(id)
                .stream().map(foto -> foto.getUrl()).toList();
        List<ClasificadoVarianteDto> variantes = varianteRepository.findByClasificadoIdOrderByOrdenAsc(id)
                .stream()
                .map(v -> new ClasificadoVarianteDto(v.getEtiqueta(), v.getPrecio()))
                .toList();
        return mapearDto(clasificado, fotos, variantes, false);
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public ClasificadoDto crear(ClasificadoRequest req, Integer usuarioId) {
        Usuario usuario = obtenerUsuarioAutenticado(usuarioId);

        Categoria cat = categoriaService.obtenerParaPublicacion(
                "clasificado", req.categoriaSlug(), req.categoriaNombre(), "Categoría no válida");

        Clasificado c = new Clasificado();
        c.setUsuario(usuario);
        c.setCategoria(cat);
        aplicarDatos(c, req);
        c.setCodigoPublico(CodigoPublico.generar(
                c.getTitulo(), clasificadoRepository::existsByCodigoPublico));

        Clasificado guardado = clasificadoRepository.save(c);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        List<ClasificadoVarianteDto> variantes = guardarVariantes(guardado, req.variantes());
        publicarCambio();
        return mapearDto(guardado, fotos, variantes, true);
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public ClasificadoDto editar(Integer id, ClasificadoRequest req, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Clasificado c = clasificadoRepository.findByIdConRelaciones(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        verificarPermiso(c, actual);

        Categoria cat = categoriaService.obtenerParaPublicacion(
                "clasificado", req.categoriaSlug(), req.categoriaNombre(), "Categoría de clasificado no válida");

        c.setCategoria(cat);
        aplicarDatos(c, req);
        if (c.getCodigoPublico() == null || c.getCodigoPublico().isBlank()) {
            c.setCodigoPublico(CodigoPublico.generar(
                    c.getTitulo(), clasificadoRepository::existsByCodigoPublico));
        }

        Clasificado guardado = clasificadoRepository.save(c);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        List<ClasificadoVarianteDto> variantes = guardarVariantes(guardado, req.variantes());
        publicarCambio();
        return mapearDto(guardado, fotos, variantes, true);
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public Map<String, Object> cambiarActivo(Integer id, Boolean activo, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Clasificado c = clasificadoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        verificarPermiso(c, actual);

        boolean nuevoEstado = activo != null ? activo : !Boolean.TRUE.equals(c.getActivo());
        c.setActivo(nuevoEstado);
        clasificadoRepository.save(c);
        publicarCambio();

        return Map.of("id", id, "activo", nuevoEstado);
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public void eliminar(Integer id, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Clasificado c = clasificadoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        verificarPermiso(c, actual);

        clasificadoRepository.delete(c);
        publicarCambio();
    }

    private Usuario obtenerUsuarioAutenticado(Integer usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario no encontrado"));
    }

    private void verificarPermiso(Clasificado c, Usuario actual) {
        boolean esDueno = c.getUsuario().getId().equals(actual.getId());
        boolean esAdmin = Boolean.TRUE.equals(actual.getEsAdmin());

        if (!esDueno && !esAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tenés permiso para modificar este producto");
        }
    }

    private void aplicarDatos(Clasificado c, ClasificadoRequest req) {
        c.setTitulo(req.titulo().trim());
        c.setPrecio(req.precio());
        c.setEstado(req.estado().trim().toLowerCase());
        c.setBarrio(req.barrio());
        c.setDescripcion(req.descripcion());
        c.setWhatsapp(req.whatsapp());
        if (req.activo() != null) {
            c.setActivo(req.activo());
        }
    }

    private ClasificadoDto mapearDto(
            Clasificado c,
            List<String> fotos,
            List<ClasificadoVarianteDto> variantes,
            boolean incluirVendedorId
    ) {
        return new ClasificadoDto(
                c.getId(),
                c.getCodigoPublico(),
                c.getCategoria().getSlug(),
                c.getCategoria().getNombre(),
                c.getTitulo(),
                c.getPrecio(),
                c.getEstado(),
                c.getBarrio(),
                c.getDescripcion(),
                c.getWhatsapp(),
                Boolean.TRUE.equals(c.getActivo()),
                c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null,
                c.getUsuario().getNombre(),
                incluirVendedorId ? c.getUsuario().getId() : null,
                c.getUsuario().getEmail() != null
                        && c.getUsuario().getEmail().toLowerCase(java.util.Locale.ROOT).endsWith("@redtrejo.local"),
                fotos.isEmpty() ? null : fotos.get(0),
                fotos,
                variantes
        );
    }

    private List<String> guardarFotos(Clasificado c, List<String> urls) {
        if (urls == null) {
            return fotoRepository.findByClasificadoIdOrderByPosicionAsc(c.getId())
                    .stream().map(foto -> foto.getUrl()).toList();
        }
        fotoRepository.deleteByClasificadoId(c.getId());
        fotoRepository.flush();
        List<String> limpias = urls.stream()
                .filter(u -> u != null && !u.isBlank())
                .map(url -> url.trim())
                .filter(u -> u.startsWith("https://"))
                .limit(3)
                .toList();
        int pos = 1;
        for (String url : limpias) {
            ClasificadoFoto f = new ClasificadoFoto();
            f.setClasificado(c);
            f.setUrl(url);
            f.setPosicion(pos++);
            fotoRepository.save(f);
        }
        return limpias;
    }

    private List<ClasificadoVarianteDto> guardarVariantes(Clasificado c, List<ClasificadoVarianteDto> items) {
        if (items == null) {
            return varianteRepository.findByClasificadoIdOrderByOrdenAsc(c.getId())
                    .stream()
                    .map(v -> new ClasificadoVarianteDto(v.getEtiqueta(), v.getPrecio()))
                    .toList();
        }
        varianteRepository.deleteByClasificadoId(c.getId());
        varianteRepository.flush();

        List<ClasificadoVarianteDto> limpias = items.stream()
                .filter(v -> v != null && v.etiqueta() != null && !v.etiqueta().isBlank())
                .map(v -> new ClasificadoVarianteDto(
                        v.etiqueta().trim(),
                        (v.precio() != null && v.precio() > 0) ? v.precio() : null
                ))
                .limit(20)
                .toList();

        int orden = 1;
        for (ClasificadoVarianteDto dto : limpias) {
            ClasificadoVariante entidad = new ClasificadoVariante();
            entidad.setClasificado(c);
            entidad.setEtiqueta(dto.etiqueta());
            entidad.setPrecio(dto.precio());
            entidad.setOrden(orden++);
            varianteRepository.save(entidad);
        }
        return limpias;
    }

    private void publicarCambio() {
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CLASIFICADOS"));
    }
}