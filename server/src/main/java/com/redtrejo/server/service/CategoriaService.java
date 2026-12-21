package com.redtrejo.server.service;

import com.redtrejo.server.dto.CategoriaDto;
import com.redtrejo.server.dto.CategoriaContenidoDto;
import com.redtrejo.server.dto.CategoriaRequest;
import com.redtrejo.server.dto.SubcategoriaDto;
import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.entity.Clasificado;
import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.repository.CategoriaRepository;
import com.redtrejo.server.repository.CalificacionRepository;
import com.redtrejo.server.repository.ClasificadoRepository;
import com.redtrejo.server.repository.ClasificadoFotoRepository;
import com.redtrejo.server.repository.ProfesionalRepository;
import com.redtrejo.server.repository.ProfesionalFotoRepository;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CategoriaService {

    private static final String TIPO_SERVICIO = "servicio";
    private static final String TIPO_CLASIFICADO = "clasificado";
    private static final Pattern MARCADOR_SUBRUBRO = Pattern.compile("\\s+\\[(?:Sub)?Rubro:\\s*(.*?)\\]$", Pattern.CASE_INSENSITIVE);
    private static final int MAX_TITULO = 120;

    private final CategoriaRepository categoriaRepository;
    private final ProfesionalRepository profesionalRepository;
    private final ClasificadoRepository clasificadoRepository;
    private final ProfesionalFotoRepository profesionalFotoRepository;
    private final ClasificadoFotoRepository clasificadoFotoRepository;
    private final CalificacionRepository calificacionRepository;
    private final ApplicationEventPublisher eventPublisher;

    public CategoriaService(
            CategoriaRepository categoriaRepository,
            ProfesionalRepository profesionalRepository,
            ClasificadoRepository clasificadoRepository,
            ProfesionalFotoRepository profesionalFotoRepository,
            ClasificadoFotoRepository clasificadoFotoRepository,
            CalificacionRepository calificacionRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.categoriaRepository = categoriaRepository;
        this.profesionalRepository = profesionalRepository;
        this.clasificadoRepository = clasificadoRepository;
        this.profesionalFotoRepository = profesionalFotoRepository;
        this.clasificadoFotoRepository = clasificadoFotoRepository;
        this.calificacionRepository = calificacionRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    @Cacheable("categorias")
    public List<CategoriaDto> obtenerActivas() {
        return convertir(ordenarGeneralesUltimo(categoriaRepository.findByActivaTrueOrderByTipoAscOrdenAsc()), false);
    }

    @Transactional(readOnly = true)
    public List<CategoriaDto> obtenerTodasAdmin() {
        return convertir(ordenarGeneralesUltimo(categoriaRepository.findAllByOrderByTipoAscOrdenAsc()), true);
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> crear(CategoriaRequest request) {
        validar(request);
        String slug = crearSlug(request.nombre());
        List<String> tipos = tiposParaContexto(request.contexto());
        for (String tipo : tipos) {
            validarSlugDisponible(tipo, slug, null);
            Categoria categoria = nuevaCategoria(request, tipo, slug);
            categoria = categoriaRepository.save(categoria);
            insertarEnPosicion(tipo, categoria, request.posicion());
        }
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> editar(Integer id, CategoriaRequest request) {
        validar(request);
        Categoria actual = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la categoría."));

        String tipoAnterior = actual.getTipo();
        String slugAnterior = actual.getSlug();
        String nuevoSlug = crearSlug(request.nombre());
        if (esCategoriaGeneral(actual) && !esCategoriaGeneral(nuevoSlug, request.nombre())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La categoría general debe conservar su nombre para permanecer fija.");
        }
        List<String> tiposDeseados = tiposParaContexto(request.contexto());
        List<String> tiposExistentes = List.of(TIPO_SERVICIO, TIPO_CLASIFICADO);
        Map<String, Categoria> pares = tiposExistentes.stream()
                .map(tipo -> tipo.equals(tipoAnterior) ? actual
                        : categoriaRepository.findByTipoAndSlug(tipo, slugAnterior).orElse(null))
                .filter(categoria -> categoria != null)
                .collect(Collectors.toMap(categoria -> categoria.getTipo(), Function.identity()));

        for (String tipo : tiposDeseados) {
            Categoria colision = categoriaRepository.findByTipoAndSlug(tipo, nuevoSlug).orElse(null);
            if (colision != null && !pares.containsValue(colision)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre en este contexto.");
            }
        }

        if (!tiposDeseados.contains(tipoAnterior)) {
            if (contarPublicaciones(actual) > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "No se puede cambiar el contexto porque hay publicaciones asociadas. Reasignalas primero.");
            }
            if (tiposDeseados.stream().anyMatch(pares::containsKey)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Ya existe la categoría en el contexto elegido; editá esa categoría directamente.");
            }
            actual.setTipo(tiposDeseados.getFirst());
            pares.remove(tipoAnterior);
            pares.put(actual.getTipo(), actual);
        }

        for (String tipoAnteriorPar : new ArrayList<>(pares.keySet())) {
            if (!tiposDeseados.contains(tipoAnteriorPar)) {
                Categoria sobrante = pares.get(tipoAnteriorPar);
                if (contarPublicaciones(sobrante) > 0) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "No se puede quitar ese contexto porque tiene publicaciones asociadas. Reasignalas primero.");
                }
                categoriaRepository.delete(sobrante);
                pares.remove(tipoAnteriorPar);
            }
        }

        for (String tipo : tiposDeseados) {
            Categoria categoria = pares.get(tipo);
            if (categoria == null) {
                categoria = nuevaCategoria(request, tipo, nuevoSlug);
            }
            actualizarDatos(categoria, request, nuevoSlug);
            categoria = categoriaRepository.save(categoria);
            pares.put(tipo, categoria);
            insertarEnPosicion(tipo, categoria, request.posicion());
        }
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> reordenar(String contexto, List<Integer> ids) {
        String tipo = tipoParaContexto(contexto);
        if (ids == null || ids.isEmpty() || new HashSet<>(ids).size() != ids.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La lista de posiciones no es válida.");
        }

        List<Categoria> existentes = categoriaRepository.findAllByTipoOrderByOrdenAsc(tipo);
        Map<Integer, Categoria> porId = existentes.stream()
                .collect(Collectors.toMap(categoria -> categoria.getId(), Function.identity()));
        if (ids.size() != existentes.size() || !porId.keySet().equals(new HashSet<>(ids))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La lista debe incluir todas las categorías del contexto.");
        }

        List<Categoria> solicitadas = ids.stream().map(porId::get).toList();
        List<Categoria> movibles = solicitadas.stream()
                .filter(categoria -> !esCategoriaGeneral(categoria))
                .collect(Collectors.toCollection(ArrayList::new));
        List<Categoria> generales = existentes.stream()
                .filter(this::esCategoriaGeneral)
                .sorted(Comparator.comparingInt(categoria -> esCategoriaVarios(categoria) ? 1 : 0))
                .collect(Collectors.toCollection(ArrayList::new));
        List<Categoria> ordenadas = new ArrayList<>(movibles);
        ordenadas.addAll(generales);
        guardarOrden(tipo, ordenadas);
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> eliminar(Integer id, Integer destinoId) {
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la categoría."));
        if (esCategoriaGeneral(categoria)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La categoría general no se puede eliminar.");
        }
        if (contarPublicaciones(categoria) > 0) {
            Categoria destino = destinoId == null
                    ? obtenerCategoriaGeneral(categoria.getTipo())
                    : categoriaRepository.findById(destinoId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la categoría destino."));
            if (destino.getId().equals(categoria.getId()) || !destino.getTipo().equals(categoria.getTipo())
                    || !Boolean.TRUE.equals(destino.getActiva())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Elegí una categoría activa del mismo contexto para mover las publicaciones.");
            }
            List<Profesional> servicios = profesionalRepository.findAllByCategoria_Id(categoria.getId());
            servicios.forEach(servicio -> servicio.setCategoria(destino));
            profesionalRepository.saveAll(servicios);
            List<Clasificado> productos = clasificadoRepository.findAllByCategoria_Id(categoria.getId());
            productos.forEach(producto -> producto.setCategoria(destino));
            clasificadoRepository.saveAll(productos);
        }

        String tipo = categoria.getTipo();
        categoriaRepository.delete(categoria);
        guardarOrden(tipo, ordenarGeneralesUltimo(categoriaRepository.findAllByTipoOrderByOrdenAsc(tipo)));
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> renombrarSubcategoria(Integer categoriaId, String nombreActual, String nombreNuevo) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        String actual = validarNombreSubcategoria(nombreActual);
        String nuevo = validarNombreSubcategoria(nombreNuevo);
        int actualizadas = actualizarSubcategoria(general, actual, nuevo, null);
        if (actualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontraron publicaciones con ese subrubro.");
        }
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> convertirSubcategoria(Integer categoriaId, String nombre, String icono) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        String nombreLimpio = validarNombreSubcategoria(nombre);
        if (icono == null || icono.isBlank() || icono.trim().length() > 40) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El ícono de la nueva categoría no es válido.");
        }
        String slug = crearSlug(nombreLimpio);
        validarSlugDisponible(general.getTipo(), slug, null);
        if (contarSubcategoria(general, nombreLimpio) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontraron publicaciones con ese subrubro.");
        }

        CategoriaRequest request = new CategoriaRequest(
                nombreLimpio,
                contextoDto(general.getTipo()),
                icono.trim(),
                null
        );
        Categoria nueva = categoriaRepository.save(nuevaCategoria(request, general.getTipo(), slug));
        insertarEnPosicion(general.getTipo(), nueva, null);
        int actualizadas = actualizarSubcategoria(general, nombreLimpio, null, nueva);
        if (actualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontraron publicaciones con ese subrubro.");
        }
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> quitarSubcategoria(Integer categoriaId, String nombre) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        String nombreLimpio = validarNombreSubcategoria(nombre);
        int actualizadas = actualizarSubcategoria(general, nombreLimpio, null, null);
        if (actualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontraron publicaciones con ese subrubro.");
        }
        publicarCambiosCatalogo();
        return obtenerTodasAdmin();
    }

    @Transactional(readOnly = true)
    public List<CategoriaContenidoDto> obtenerContenido(Integer categoriaId) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        List<CategoriaContenidoDto> contenido = new ArrayList<>();
        if (TIPO_SERVICIO.equals(general.getTipo())) {
            profesionalRepository.findAllByCategoria_Id(categoriaId).stream()
                    .map(this::contenidoServicio)
                    .forEach(contenido::add);
        } else {
            clasificadoRepository.findAllByCategoria_Id(categoriaId).stream()
                    .map(this::contenidoProducto)
                    .forEach(contenido::add);
        }
        return contenido;
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> editarContenido(
            Integer categoriaId,
            String tipo,
            Integer publicacionId,
            String titulo,
            String subcategoria
    ) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        validarTipoContenido(general, tipo);
        String tituloActualizado = construirTituloContenido(titulo, subcategoria);
        if (TIPO_SERVICIO.equals(general.getTipo())) {
            Profesional servicio = profesionalRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el servicio."));
            verificarCategoriaContenido(servicio.getCategoria().getId(), categoriaId);
            servicio.setNombre(tituloActualizado);
            profesionalRepository.save(servicio);
            publicarCambioContenido("PROFESIONALES");
        } else {
            Clasificado producto = clasificadoRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el producto."));
            verificarCategoriaContenido(producto.getCategoria().getId(), categoriaId);
            producto.setTitulo(tituloActualizado);
            clasificadoRepository.save(producto);
            publicarCambioContenido("CLASIFICADOS");
        }
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> moverContenido(
            Integer categoriaId,
            String tipo,
            Integer publicacionId,
            Integer destinoId,
            String destinoNombre,
            String icono
    ) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        validarTipoContenido(general, tipo);
        Categoria destino;
        if (destinoId != null) {
            destino = categoriaRepository.findById(destinoId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la categoría destino."));
        } else {
            String nombreNuevo = destinoNombre == null ? "" : destinoNombre.trim();
            if (nombreNuevo.isBlank() || nombreNuevo.length() > 60) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Ingresá un nombre de hasta 60 caracteres para la categoría nueva.");
            }
            String slug = crearSlug(nombreNuevo);
            validarSlugDisponible(general.getTipo(), slug, null);
            String iconoNuevo = icono == null || icono.isBlank() ? "tag" : icono.trim();
            if (iconoNuevo.length() > 40) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El ícono de la categoría no es válido.");
            }
            CategoriaRequest nuevaRequest = new CategoriaRequest(
                    nombreNuevo, contextoDto(general.getTipo()), iconoNuevo, null
            );
            destino = categoriaRepository.save(nuevaCategoria(nuevaRequest, general.getTipo(), slug));
            insertarEnPosicion(general.getTipo(), destino, null);
        }
        if (!general.getTipo().equals(destino.getTipo()) || !Boolean.TRUE.equals(destino.getActiva())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Elegí una categoría activa del mismo contexto para mover la publicación.");
        }

        if (TIPO_SERVICIO.equals(general.getTipo())) {
            Profesional servicio = profesionalRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el servicio."));
            verificarCategoriaContenido(servicio.getCategoria().getId(), categoriaId);
            servicio.setCategoria(destino);
            servicio.setNombre(quitarSubrubro(servicio.getNombre()));
            profesionalRepository.save(servicio);
            publicarCambioContenido("PROFESIONALES");
        } else {
            Clasificado producto = clasificadoRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el producto."));
            verificarCategoriaContenido(producto.getCategoria().getId(), categoriaId);
            producto.setCategoria(destino);
            producto.setTitulo(quitarSubrubro(producto.getTitulo()));
            clasificadoRepository.save(producto);
            publicarCambioContenido("CLASIFICADOS");
        }
        return obtenerTodasAdmin();
    }

    @Transactional
    @CacheEvict(value = {"categorias", "profesionales", "clasificados"}, allEntries = true)
    public List<CategoriaDto> eliminarContenido(Integer categoriaId, String tipo, Integer publicacionId) {
        Categoria general = obtenerCategoriaGeneralPorId(categoriaId);
        validarTipoContenido(general, tipo);
        if (TIPO_SERVICIO.equals(general.getTipo())) {
            Profesional servicio = profesionalRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el servicio."));
            verificarCategoriaContenido(servicio.getCategoria().getId(), categoriaId);
            profesionalFotoRepository.deleteByProfesionalId(publicacionId);
            profesionalFotoRepository.flush();
            calificacionRepository.deleteByProfesional_Id(publicacionId);
            calificacionRepository.flush();
            profesionalRepository.delete(servicio);
            publicarCambioContenido("PROFESIONALES");
        } else {
            Clasificado producto = clasificadoRepository.findById(publicacionId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el producto."));
            verificarCategoriaContenido(producto.getCategoria().getId(), categoriaId);
            clasificadoFotoRepository.deleteByClasificadoId(publicacionId);
            clasificadoFotoRepository.flush();
            clasificadoRepository.delete(producto);
            publicarCambioContenido("CLASIFICADOS");
        }
        return obtenerTodasAdmin();
    }

    @CacheEvict(value = "categorias", allEntries = true)
    public Categoria obtenerParaPublicacion(
            String tipo,
            String slug,
            String nombrePersonalizado,
            String mensajeCategoriaInvalida
    ) {
        if (nombrePersonalizado != null && !nombrePersonalizado.isBlank()) {
            if (nombrePersonalizado.trim().length() > 60) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La categoría personalizada no puede superar 60 caracteres");
            }
            return obtenerCategoriaGeneral(tipo);
        }

        return categoriaRepository.findByTipoAndSlug(tipo, slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, mensajeCategoriaInvalida));
    }

    private Categoria nuevaCategoria(CategoriaRequest request, String tipo, String slug) {
        Categoria categoria = new Categoria();
        categoria.setTipo(tipo);
        categoria.setGrupo(TIPO_SERVICIO.equals(tipo) ? "Servicios" : "Compra / Venta");
        categoria.setSlug(slug);
        categoria.setNombre(request.nombre().trim());
        categoria.setIcono(request.icono().trim());
        categoria.setOrden(1);
        categoria.setActiva(true);
        return categoria;
    }

    private void actualizarDatos(Categoria categoria, CategoriaRequest request, String slug) {
        categoria.setNombre(request.nombre().trim());
        categoria.setSlug(slug);
        categoria.setIcono(request.icono().trim());
        categoria.setActiva(true);
    }

    private void validar(CategoriaRequest request) {
        if (request == null || request.nombre() == null || request.nombre().isBlank()
                || request.nombre().trim().length() > 60
                || request.icono() == null || request.icono().isBlank() || request.icono().trim().length() > 40) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresá un nombre y un ícono válidos.");
        }
        tiposParaContexto(request.contexto());
    }

    private List<String> tiposParaContexto(String contexto) {
        String valor = contexto == null ? "" : contexto.trim().toUpperCase(Locale.ROOT);
        return switch (valor) {
            case "SERVICIO" -> List.of(TIPO_SERVICIO);
            case "PRODUCTO" -> List.of(TIPO_CLASIFICADO);
            case "AMBOS" -> List.of(TIPO_SERVICIO, TIPO_CLASIFICADO);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El contexto debe ser SERVICIO, PRODUCTO o AMBOS.");
        };
    }

    private String tipoParaContexto(String contexto) {
        List<String> tipos = tiposParaContexto(contexto);
        if (tipos.size() != 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reordená un solo contexto por vez.");
        }
        return tipos.getFirst();
    }

    private void validarSlugDisponible(String tipo, String slug, Integer idIgnorado) {
        Categoria existente = categoriaRepository.findByTipoAndSlug(tipo, slug).orElse(null);
        if (existente != null && !existente.getId().equals(idIgnorado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre en este contexto.");
        }
    }

    private String crearSlug(String nombre) {
        String slug = Normalizer.normalize(nombre.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (slug.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre no permite generar un slug válido.");
        }
        return slug.length() > 40 ? slug.substring(0, 40).replaceAll("-+$", "") : slug;
    }

    private void insertarEnPosicion(String tipo, Categoria categoria, Integer posicion) {
        List<Categoria> lista = categoriaRepository.findAllByTipoOrderByOrdenAsc(tipo).stream()
                .filter(item -> !item.getId().equals(categoria.getId()))
                .collect(Collectors.toCollection(ArrayList::new));
        lista.add(categoria);
        List<Categoria> generales = lista.stream().filter(this::esCategoriaGeneral)
                .sorted(Comparator.comparing(item -> item.getOrden())).toList();
        List<Categoria> normales = lista.stream().filter(item -> !esCategoriaGeneral(item))
                .sorted(Comparator.comparing(item -> item.getOrden()))
                .collect(Collectors.toCollection(ArrayList::new));

        if (esCategoriaGeneral(categoria)) {
            generales = new ArrayList<>(generales);
            normales.addAll(generales);
        } else {
            int indice = posicion == null ? normales.size() - 1
                    : Math.max(0, Math.min(posicion - 1, normales.size() - 1));
            normales.remove(categoria);
            normales.add(indice, categoria);
            normales.addAll(generales);
        }
        guardarOrden(tipo, normales);
    }

    private void guardarOrden(String tipo, List<Categoria> ordenadas) {
        if (ordenadas.stream().anyMatch(categoria -> !tipo.equals(categoria.getTipo()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La lista contiene categorías de otro contexto.");
        }
        List<Categoria> lista = ordenadas.stream()
                .filter(categoria -> !esCategoriaVarios(categoria))
                .collect(Collectors.toCollection(ArrayList::new));
        List<Categoria> varios = ordenadas.stream()
                .filter(this::esCategoriaVarios)
                .collect(Collectors.toCollection(ArrayList::new));
        for (int indice = 0; indice < lista.size(); indice++) {
            lista.get(indice).setOrden(indice + 1);
        }
        int ordenVarios = Math.max(999, lista.size() + 1);
        for (int indice = 0; indice < varios.size(); indice++) {
            varios.get(indice).setOrden(ordenVarios + indice);
            lista.add(varios.get(indice));
        }
        categoriaRepository.saveAll(lista);
    }

    private List<Categoria> ordenarGeneralesUltimo(List<Categoria> categorias) {
        return categorias.stream()
                .sorted(Comparator.comparing((Categoria categoria) -> categoria.getTipo())
                        .thenComparingInt(categoria -> esCategoriaGeneral(categoria) ? 1 : 0)
                        .thenComparingInt(categoria -> esCategoriaVarios(categoria) ? 1 : 0)
                        .thenComparing(categoria -> categoria.getOrden(),
                                Comparator.nullsLast((a, b) -> Integer.compare(a, b)))
                        .thenComparing(categoria -> categoria.getId()))
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private boolean esCategoriaGeneral(Categoria categoria) {
        return esCategoriaGeneral(categoria.getSlug(), categoria.getNombre());
    }

    private boolean esCategoriaVarios(Categoria categoria) {
        return normalizar(categoria.getSlug() + " " + categoria.getNombre()).contains("varios");
    }

    private boolean esCategoriaGeneral(String slug, String nombre) {
        String clave = normalizar(slug + " " + nombre);
        return clave.contains("varios") || clave.contains("otros") || clave.contains("otros servicios");
    }

    private String normalizar(String valor) {
        return Normalizer.normalize(valor == null ? "" : valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT);
    }

    private Categoria obtenerCategoriaGeneralPorId(Integer id) {
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la categoría."));
        if (!esCategoriaGeneral(categoria)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La gestión de subrubros solo está disponible en Varios u Otros.");
        }
        return categoria;
    }

    private String validarNombreSubcategoria(String nombre) {
        String limpio = nombre == null ? "" : nombre.trim();
        if (limpio.isBlank() || limpio.length() > 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre del subrubro es obligatorio y no puede superar 60 caracteres.");
        }
        return limpio;
    }

    private int contarSubcategoria(Categoria categoria, String nombre) {
        String clave = normalizar(nombre);
        int cantidad = 0;
        for (Profesional servicio : profesionalRepository.findAllByCategoria_Id(categoria.getId())) {
            if (clave.equals(normalizar(extraerSubrubro(servicio.getNombre())))) cantidad++;
        }
        for (Clasificado producto : clasificadoRepository.findAllByCategoria_Id(categoria.getId())) {
            if (clave.equals(normalizar(extraerSubrubro(producto.getTitulo())))) cantidad++;
        }
        return cantidad;
    }

    private int actualizarSubcategoria(
            Categoria categoria,
            String nombreActual,
            String nombreNuevo,
            Categoria categoriaDestino
    ) {
        String claveActual = normalizar(nombreActual);
        List<Profesional> serviciosActualizados = new ArrayList<>();
        for (Profesional servicio : profesionalRepository.findAllByCategoria_Id(categoria.getId())) {
            if (!claveActual.equals(normalizar(extraerSubrubro(servicio.getNombre())))) continue;
            servicio.setNombre(nombreNuevo == null
                    ? quitarSubrubro(servicio.getNombre())
                    : reemplazarSubrubro(servicio.getNombre(), nombreNuevo));
            if (categoriaDestino != null) servicio.setCategoria(categoriaDestino);
            serviciosActualizados.add(servicio);
        }
        if (!serviciosActualizados.isEmpty()) profesionalRepository.saveAll(serviciosActualizados);

        List<Clasificado> productosActualizados = new ArrayList<>();
        for (Clasificado producto : clasificadoRepository.findAllByCategoria_Id(categoria.getId())) {
            if (!claveActual.equals(normalizar(extraerSubrubro(producto.getTitulo())))) continue;
            producto.setTitulo(nombreNuevo == null
                    ? quitarSubrubro(producto.getTitulo())
                    : reemplazarSubrubro(producto.getTitulo(), nombreNuevo));
            if (categoriaDestino != null) producto.setCategoria(categoriaDestino);
            productosActualizados.add(producto);
        }
        if (!productosActualizados.isEmpty()) clasificadoRepository.saveAll(productosActualizados);
        return serviciosActualizados.size() + productosActualizados.size();
    }

    private String extraerSubrubro(String titulo) {
        Matcher matcher = MARCADOR_SUBRUBRO.matcher(titulo == null ? "" : titulo);
        return matcher.find() ? matcher.group(1).trim() : null;
    }

    private String quitarSubrubro(String titulo) {
        if (titulo == null) return null;
        Matcher matcher = MARCADOR_SUBRUBRO.matcher(titulo);
        return matcher.find() ? titulo.substring(0, matcher.start()).stripTrailing() : titulo;
    }

    private String reemplazarSubrubro(String titulo, String nombreNuevo) {
        if (titulo == null) return null;
        Matcher matcher = MARCADOR_SUBRUBRO.matcher(titulo);
        if (!matcher.find()) return titulo;
        String base = titulo.substring(0, matcher.start()).stripTrailing();
        String actualizado = base + " [Rubro: " + nombreNuevo + "]";
        if (actualizado.length() > MAX_TITULO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El nuevo nombre del subrubro haría que un título supere los 120 caracteres.");
        }
        return actualizado;
    }

    private long contarPublicaciones(Categoria categoria) {
        return profesionalRepository.countByCategoria_Id(categoria.getId())
                + clasificadoRepository.countByCategoria_Id(categoria.getId());
    }

    private List<CategoriaDto> convertir(List<Categoria> categorias, boolean incluirSubcategorias) {
        return categorias.stream().map(categoria -> new CategoriaDto(
                categoria.getId(),
                categoria.getNombre(),
                contextoDto(categoria.getTipo()),
                categoria.getIcono(),
                categoria.getOrden(),
                profesionalRepository.countByCategoria_Id(categoria.getId()),
                clasificadoRepository.countByCategoria_Id(categoria.getId()),
                categoria.getSlug(),
                categoria.getGrupo(),
                categoria.getClaves(),
                Boolean.TRUE.equals(categoria.getActiva()),
                incluirSubcategorias && esCategoriaGeneral(categoria)
                        ? obtenerSubcategorias(categoria)
                        : List.of()
        )).toList();
    }

    private List<SubcategoriaDto> obtenerSubcategorias(Categoria categoria) {
        Map<String, String> nombres = new LinkedHashMap<>();
        Map<String, Long> cantidades = new LinkedHashMap<>();
        profesionalRepository.findAllByCategoria_Id(categoria.getId())
                .forEach(servicio -> agregarSubcategoria(servicio.getNombre(), nombres, cantidades));
        clasificadoRepository.findAllByCategoria_Id(categoria.getId())
                .forEach(producto -> agregarSubcategoria(producto.getTitulo(), nombres, cantidades));
        return nombres.entrySet().stream()
                .map(entry -> new SubcategoriaDto(entry.getValue(), cantidades.get(entry.getKey())))
                .toList();
    }

    private void agregarSubcategoria(String titulo, Map<String, String> nombres, Map<String, Long> cantidades) {
        String nombre = extraerSubrubro(titulo);
        if (nombre == null || nombre.isBlank()) return;
        String clave = normalizar(nombre);
        nombres.putIfAbsent(clave, nombre);
        cantidades.merge(clave, 1L, (a, b) -> Long.sum(a, b));
    }

    private CategoriaContenidoDto contenidoServicio(Profesional servicio) {
        return new CategoriaContenidoDto(
                servicio.getId(),
                "SERVICIO",
                quitarSubrubro(servicio.getNombre()),
                extraerSubrubro(servicio.getNombre()),
                Boolean.TRUE.equals(servicio.getActivo()) ? "ACTIVA" : "PAUSADA",
                null
        );
    }

    private CategoriaContenidoDto contenidoProducto(Clasificado producto) {
        return new CategoriaContenidoDto(
                producto.getId(),
                "PRODUCTO",
                quitarSubrubro(producto.getTitulo()),
                extraerSubrubro(producto.getTitulo()),
                Boolean.TRUE.equals(producto.getActivo()) ? "ACTIVA" : "PAUSADA",
                producto.getEstado()
        );
    }

    private String construirTituloContenido(String titulo, String subcategoria) {
        String base = titulo == null ? "" : quitarSubrubro(titulo.trim());
        if (base.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El título no puede quedar vacío.");
        }
        String rubro = subcategoria == null || subcategoria.isBlank()
                ? null
                : validarNombreSubcategoria(subcategoria);
        String resultado = rubro == null ? base : base + " [Rubro: " + rubro + "]";
        if (resultado.length() > MAX_TITULO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El título no puede superar los 120 caracteres.");
        }
        return resultado;
    }

    private void validarTipoContenido(Categoria categoria, String tipo) {
        String valor = tipo == null ? "" : tipo.trim().toLowerCase(Locale.ROOT);
        boolean esServicio = TIPO_SERVICIO.equals(categoria.getTipo());
        boolean coincide = esServicio
                ? "servicio".equals(valor) || "profesional".equals(valor)
                : "producto".equals(valor) || "clasificado".equals(valor);
        if (!coincide) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El tipo de publicación no coincide con el contexto de la categoría.");
        }
    }

    private void verificarCategoriaContenido(Integer publicacionCategoriaId, Integer categoriaId) {
        if (!categoriaId.equals(publicacionCategoriaId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "La publicación ya no pertenece a esta categoría.");
        }
    }

    private String contextoDto(String tipo) {
        return TIPO_SERVICIO.equals(tipo) ? "SERVICIO" : "PRODUCTO";
    }

    private void publicarCambiosCatalogo() {
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CATEGORIAS"));
        eventPublisher.publishEvent(new RecursoActualizadoEvent("PROFESIONALES"));
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CLASIFICADOS"));
    }

    private void publicarCambioContenido(String tipoPublicacion) {
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CATEGORIAS"));
        eventPublisher.publishEvent(new RecursoActualizadoEvent(tipoPublicacion));
    }

    private Categoria obtenerCategoriaGeneral(String tipo) {
        List<String> slugsPreferidos = TIPO_SERVICIO.equals(tipo)
                ? List.of("otros", "varios", "otros-servicios")
                : List.of("varios", "otros");
        for (String slugGeneral : slugsPreferidos) {
            var existente = categoriaRepository.findByTipoAndSlug(tipo, slugGeneral);
            if (existente.isPresent()) {
                Categoria categoria = existente.get();
                if (!Boolean.TRUE.equals(categoria.getActiva())) {
                    categoria.setActiva(true);
                    Categoria guardada = categoriaRepository.save(categoria);
                    eventPublisher.publishEvent(new RecursoActualizadoEvent("CATEGORIAS"));
                    return guardada;
                }
                return categoria;
            }
        }

        String slugGeneral = TIPO_SERVICIO.equals(tipo) ? "otros" : "varios";
        Categoria categoria = new Categoria();
        categoria.setTipo(tipo);
        categoria.setGrupo(TIPO_SERVICIO.equals(tipo) ? "Otros servicios" : "Otros");
        categoria.setSlug(slugGeneral);
        categoria.setNombre(TIPO_SERVICIO.equals(tipo) ? "Otros" : "Varios");
        categoria.setIcono(TIPO_SERVICIO.equals(tipo) ? "briefcase" : "tag");
        categoria.setOrden(999);
        categoria.setActiva(true);
        Categoria guardada = categoriaRepository.save(categoria);
        eventPublisher.publishEvent(new RecursoActualizadoEvent("CATEGORIAS"));
        return guardada;
    }
}
