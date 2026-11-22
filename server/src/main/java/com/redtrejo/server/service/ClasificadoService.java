package com.redtrejo.server.service;

import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoRequest;
import com.redtrejo.server.entity.*;
import com.redtrejo.server.repository.*;
import jakarta.persistence.EntityManager;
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
    private final EntityManager entityManager;

    public ClasificadoService(
            ClasificadoRepository clasificadoRepository,
            ClasificadoFotoRepository fotoRepository,
            CategoriaRepository categoriaRepository,
            UsuarioRepository usuarioRepository,
            EntityManager entityManager
    ) {
        this.clasificadoRepository = clasificadoRepository;
        this.fotoRepository = fotoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioRepository = usuarioRepository;
        this.entityManager = entityManager;
    }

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
    public ClasificadoDto crear(ClasificadoRequest req) {
        Categoria cat = categoriaRepository.findByTipoAndSlug("clasificado", req.categoriaSlug())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Categoría de clasificado no válida"));

        Integer uid = req.usuarioId() != null ? req.usuarioId() : 1;
        Usuario usuario = usuarioRepository.findById(uid)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuario no encontrado"));

        Clasificado c = new Clasificado();
        c.setUsuario(usuario);
        c.setCategoria(cat);
        aplicarDatos(c, req);

        Clasificado guardado = clasificadoRepository.saveAndFlush(c);
        entityManager.refresh(guardado);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        return mapearDto(guardado, fotos);
    }

    @Transactional
    public ClasificadoDto editar(Integer id, ClasificadoRequest req) {
        Clasificado c = clasificadoRepository.findByIdConRelaciones(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        Categoria cat = categoriaRepository.findByTipoAndSlug("clasificado", req.categoriaSlug())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Categoría de clasificado no válida"));

        c.setCategoria(cat);
        aplicarDatos(c, req);

        Clasificado guardado = clasificadoRepository.save(c);
        List<String> fotos = guardarFotos(guardado, req.fotos());
        return mapearDto(guardado, fotos);
    }

    @Transactional
    public Map<String, Object> cambiarActivo(Integer id, Boolean activo) {
        Clasificado c = clasificadoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));

        boolean nuevoEstado = activo != null ? activo : !Boolean.TRUE.equals(c.getActivo());
        c.setActivo(nuevoEstado);
        clasificadoRepository.save(c);

        return Map.of("id", id, "activo", nuevoEstado);
    }

    @Transactional
    public void eliminar(Integer id) {
        if (!clasificadoRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado");
        }
        clasificadoRepository.deleteById(id);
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
                .limit(3)
                .toList();
        int pos = 1;
        for (String url : limpias) {
            ClasificadoFoto f = new ClasificadoFoto();
            f.setClasificado(c);
            f.setUrl(url.trim());
            f.setPosicion(pos++);
            fotoRepository.save(f);
        }
        return limpias;
    }
}
