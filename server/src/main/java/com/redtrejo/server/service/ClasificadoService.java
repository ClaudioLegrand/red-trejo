package com.redtrejo.server.service;

import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoRequest;
import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.ClasificadoFoto;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.repository.CategoriaRepository;
import com.redtrejo.server.repository.ClasificadoFotoRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.UsuarioRepository;
import com.redtrejo.server.event.RecursoActualizadoEvent;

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
import java.util.stream.Collectors;

@Service
public class ClasificadoService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final ClasificadoRepository clasificadoRepository;
    private final ClasificadoFotoRepository fotoRepository;
    private final CategoriaRepository categoriaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ClasificadoService(
            ClasificadoRepository clasificadoRepository,
            ClasificadoFotoRepository fotoRepository,
            CategoriaRepository categoriaRepository,
            UsuarioRepository usuarioRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.clasificadoRepository = clasificadoRepository;
        this.fotoRepository = fotoRepository;
        this.categoriaRepository = categoriaRepository;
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
                        Collectors.mapping(ClasificadoFoto::getUrl, Collectors.toList())
                ));

        return lista.stream()
                .map(c -> mapearDto(c, fotosPorClas.getOrDefault(c.getId(), List.of())))
                .toList();
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public ClasificadoDto crear(ClasificadoRequest req, Integer usuarioId) {
        Usuario usuario = obtenerUsuarioAutenticado(usuarioId);

        Categoria cat = categoriaRepository.findByTipoAndSlug("clasificado", req.categoriaSlug())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Categoría no válida"));

        Clasificado c = new Clasificado();
        c.setUsuario(usuario);
        c.setCategoria(cat);
        aplicarDatos(c, req);

        Clasificado guardado = clasificadoRepository.save(c);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        publicarCambio();
        return mapearDto(guardado, fotos);
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public ClasificadoDto editar(Integer id, ClasificadoRequest req, Integer usuarioId) {
        Usuario actual = obtenerUsuarioAutenticado(usuarioId);

        Clasificado c = clasificadoRepository.findByIdConRelaciones(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        verificarPermiso(c, actual);

        Categoria cat = categoriaRepository.findByTipoAndSlug("clasificado", req.categoriaSlug())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Categoría de clasificado no válida"));

        c.setCategoria(cat);
        aplicarDatos(c, req);

        Clasificado guardado = clasificadoRepository.save(c);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        publicarCambio();
        return mapearDto(guardado, fotos);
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

    private ClasificadoDto mapearDto(Clasificado c, List<String> fotos) {
        return new ClasificadoDto(
                c.getId(),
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
                c.getUsuario().getId(),
                fotos.isEmpty() ? null : fotos.get(0),
                fotos
        );
    }

    private List<String> guardarFotos(Clasificado c, List<String> urls) {
        if (urls == null) {
            return fotoRepository.findByClasificadoIdOrderByPosicionAsc(c.getId())
                    .stream().map(ClasificadoFoto::getUrl).toList();
        }
        fotoRepository.deleteByClasificadoId(c.getId());
        fotoRepository.flush();
        List<String> limpias = urls.stream()
                .filter(u -> u != null && !u.isBlank())
                .map(String::trim)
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

    private void publicarCambio() {
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CLASIFICADOS"));
    }
}