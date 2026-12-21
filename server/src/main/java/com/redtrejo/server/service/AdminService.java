package com.redtrejo.server.service;

import com.redtrejo.server.dto.BannerDto;
import com.redtrejo.server.dto.BannerRequest;
import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ClasificadoVarianteDto;
import com.redtrejo.server.dto.ProfesionalDto;
import com.redtrejo.server.dto.PromocionAdminRequest;
import com.redtrejo.server.dto.PromocionAdminResponse;
import com.redtrejo.server.entity.*;
import com.redtrejo.server.repository.*;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.cache.annotation.CacheEvict;
import java.time.format.DateTimeParseException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class AdminService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final String EMAIL_VALIDO = "^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$";
    private static final AtomicLong EMAIL_INTERNO_TIMESTAMP = new AtomicLong();

    private final UsuarioRepository usuarioRepository;
    private final ProfesionalRepository profesionalRepository;
    private final ProfesionalFotoRepository profesionalFotoRepository;
    private final CalificacionRepository calificacionRepository;
    private final ClasificadoRepository clasificadoRepository;
    private final ClasificadoFotoRepository clasificadoFotoRepository;
    private final BannerRepository bannerRepository;
    private final RegistroActividadRepository registroRepository;
    private final FarmaciaRepository farmaciaRepository;
    private final TurnoFarmaciaRepository turnoFarmaciaRepository;
    private final ColectivoRepository colectivoRepository;
    private final EmergenciaRepository emergenciaRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final ClasificadoVarianteRepository clasificadoVarianteRepository;

    public AdminService(
            UsuarioRepository usuarioRepository,
            ProfesionalRepository profesionalRepository,
            ProfesionalFotoRepository profesionalFotoRepository,
            CalificacionRepository calificacionRepository,
            ClasificadoRepository clasificadoRepository,
            ClasificadoFotoRepository clasificadoFotoRepository,
            BannerRepository bannerRepository,
            RegistroActividadRepository registroRepository,
            FarmaciaRepository farmaciaRepository,
            TurnoFarmaciaRepository turnoFarmaciaRepository,
            ColectivoRepository colectivoRepository,
            EmergenciaRepository emergenciaRepository,
            ApplicationEventPublisher eventPublisher,
            ClasificadoVarianteRepository clasificadoVarianteRepository
    ) {
        this.usuarioRepository = usuarioRepository;
        this.profesionalRepository = profesionalRepository;
        this.profesionalFotoRepository = profesionalFotoRepository;
        this.calificacionRepository = calificacionRepository;
        this.clasificadoRepository = clasificadoRepository;
        this.clasificadoFotoRepository = clasificadoFotoRepository;
        this.bannerRepository = bannerRepository;
        this.registroRepository = registroRepository;
        this.farmaciaRepository = farmaciaRepository;
        this.turnoFarmaciaRepository = turnoFarmaciaRepository;
        this.colectivoRepository = colectivoRepository;
        this.emergenciaRepository = emergenciaRepository;
        this.eventPublisher = eventPublisher;
        this.clasificadoVarianteRepository = clasificadoVarianteRepository;
    }

    public void registrar(String texto) {
        registroRepository.save(new RegistroActividad(texto));
    }

    // Trae todo junto para el Panel Admin y para que "Mi Perfil" vea también los pausados
    @Transactional(readOnly = true)
    public Map<String, Object> obtenerTodoAdmin() {
        var usuarios = usuarioRepository.findAll().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("nombre", u.getNombre());
            m.put("email", u.getEmail());
            m.put("esAdmin", Boolean.TRUE.equals(u.getEsAdmin()));
            m.put("alta", u.getCreadoEn() != null ? u.getCreadoEn().format(FECHA_FMT) : "");
            m.put("suspendido", Boolean.TRUE.equals(u.getSuspendido()));
            return m;
        }).toList();

        Map<Integer, List<String>> fotosProf = profesionalFotoRepository.findAllByOrderByPosicionAsc().stream()
                .collect(Collectors.groupingBy(f -> f.getProfesional().getId(),
                        Collectors.mapping(foto -> {
                            if (foto == null) throw new NullPointerException();
                            return foto.getUrl();
                        }, Collectors.toList())));

        Map<Integer, List<ProfesionalDto.ResenaDto>> resenasPorProf = calificacionRepository.findAllByOrderByCreadoEnDesc().stream()
                .collect(Collectors.groupingBy(c -> c.getProfesional().getId(),
                        Collectors.mapping(c -> new ProfesionalDto.ResenaDto(
                                c.getId(), c.getNombreAutor(), c.getEstrellas(), c.getComentario(),
                                c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null
                        ), Collectors.toList())));

        List<ProfesionalDto> profesionales = profesionalRepository.findAllConRelaciones().stream()
                .map(p -> new ProfesionalDto(
                        p.getId(), p.getCodigoPublico(), p.getCategoria().getSlug(), p.getCategoria().getNombre(),
                        p.getNombre(), p.getTelefono(), p.getWhatsapp(), p.getDescripcion(),
                        p.getDireccion(), p.getHorarios(), p.getDisponibilidad(),
                        Boolean.TRUE.equals(p.getUrgencias24()), p.getPlan(),
                        Boolean.TRUE.equals(p.getVerificado()),
                        p.getPremiumHasta(),
                        p.getPromedioEstrellas() != null ? p.getPromedioEstrellas().doubleValue() : 0.0,
                        p.getTotalCalificaciones() != null ? p.getTotalCalificaciones() : 0,
                        Boolean.TRUE.equals(p.getActivo()),
                        p.getUsuario() != null ? p.getUsuario().getNombre() : null,
                        p.getUsuario() != null ? p.getUsuario().getId() : null,
                        p.getUsuario() != null && esCuentaGestionada(p.getUsuario().getEmail()),
                        fotosProf.getOrDefault(p.getId(), List.of()),
                        resenasPorProf.getOrDefault(p.getId(), List.of()),
                        p.getPromocion(),
                        Boolean.TRUE.equals(p.getPromoActiva()),
                        p.getPromoHasta()
                )).toList();

        Map<Integer, List<String>> fotosClas = clasificadoFotoRepository.findAllByOrderByPosicionAsc().stream()
                .collect(Collectors.groupingBy(f -> f.getClasificado().getId(),
                        Collectors.mapping(foto -> {
                            if (foto == null) throw new NullPointerException();
                            return foto.getUrl();
                        }, Collectors.toList())));

        Map<Integer, List<ClasificadoVarianteDto>> variantesClas = clasificadoVarianteRepository.findAllByOrderByOrdenAsc().stream()
                .collect(Collectors.groupingBy(v -> v.getClasificado().getId(),
                        Collectors.mapping(
                                v -> new ClasificadoVarianteDto(v.getEtiqueta(), v.getPrecio()),
                                Collectors.toList()
                        )));

        List<ClasificadoDto> clasificados = clasificadoRepository.findAllConRelaciones().stream()
                .map(c -> {
                    List<String> fotos = fotosClas.getOrDefault(c.getId(), List.of());
                    return new ClasificadoDto(
                            c.getId(), c.getCodigoPublico(), c.getCategoria().getSlug(), c.getCategoria().getNombre(),
                            c.getTitulo(), c.getPrecio(), c.getEstado(), c.getBarrio(),
                            c.getDescripcion(), c.getWhatsapp(), Boolean.TRUE.equals(c.getActivo()),
                            c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null,
                            c.getUsuario().getNombre(),
                            c.getUsuario().getId(),
                            esCuentaGestionada(c.getUsuario().getEmail()),
                            fotos.isEmpty() ? null : fotos.get(0),
                            fotos,
                            variantesClas.getOrDefault(c.getId(), List.of())
                    );
                }).toList();

        var registros = registroRepository.findTop50ByOrderByCreadoEnDesc().stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("fecha", r.getCreadoEn() != null ? r.getCreadoEn().toString() : "");
            m.put("texto", r.getTexto());
            return m;
        }).toList();

        Map<String, Object> resp = new LinkedHashMap<>();
        Map<Integer, List<ProfesionalDto>> serviciosPorUsuario = profesionales.stream()
                .filter(p -> p.propietarioId() != null)
                .collect(Collectors.groupingBy(profesional -> {
                    if (profesional == null) throw new NullPointerException();
                    return profesional.propietarioId();
                }));
        Map<Integer, List<ClasificadoDto>> productosPorUsuario = clasificados.stream()
                .filter(c -> c.vendedorId() != null)
                .collect(Collectors.groupingBy(clasificado -> {
                    if (clasificado == null) throw new NullPointerException();
                    return clasificado.vendedorId();
                }));
        usuarios.forEach(usuario -> {
            Integer usuarioId = (Integer) usuario.get("id");
            usuario.put("servicios", serviciosPorUsuario.getOrDefault(usuarioId, List.of()));
            usuario.put("productos", productosPorUsuario.getOrDefault(usuarioId, List.of()));
        });
        resp.put("usuarios", usuarios);
        resp.put("profesionales", profesionales);
        resp.put("clasificados", clasificados);
        resp.put("patrocinios", bannerRepository.findAllByOrderByPosicionAscIdAsc().stream().map(BannerDto::desde).toList());
        resp.put("registros", registros);
        return resp;
    }

    @Transactional
    public Map<String, Object> crearOEncontrarUsuario(String nombre, String emailRecibido) {
        String email = normalizarEmail(emailRecibido);
        String nombreLimpio = nombre == null ? "" : nombre.trim();
        if (nombreLimpio.isBlank() || nombreLimpio.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre es obligatorio y no puede superar 120 caracteres");
        }
        if (email.isBlank()) {
            email = crearEmailInternoUnico();
        } else {
            validarEmail(email);
        }
        String emailFinal = email;

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailFinal).orElseGet(() -> {
            Usuario nuevo = new Usuario();
            nuevo.setEmail(emailFinal);
            nuevo.setNombre(nombreLimpio);
            nuevo.setGoogleId("precreated:" + UUID.randomUUID());
            nuevo.setEsAdmin(false);
            nuevo.setSuspendido(false);
            return usuarioRepository.save(nuevo);
        });

        if (!nombreLimpio.isBlank() && (usuario.getNombre() == null || usuario.getNombre().isBlank())) {
            usuario.setNombre(nombreLimpio);
            usuario = usuarioRepository.save(usuario);
        }
        return usuarioDto(usuario);
    }

    @Transactional
    @CacheEvict(value = {"profesionales", "clasificados"}, allEntries = true)
    public Map<String, Object> vincularEmail(Integer id, String emailRecibido, Integer administradorId) {
        validarAdministradorSolicitante(administradorId);
        Usuario cuentaPrecreada = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        if (Boolean.TRUE.equals(cuentaPrecreada.getEsAdmin())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No se puede editar el correo de una cuenta administradora");
        }

        String email = normalizarEmail(emailRecibido);
        validarEmail(email);

        Optional<Usuario> cuentaExistente = usuarioRepository.findByEmailIgnoreCase(email);
        Usuario resultado;
        boolean fusionada = false;
        if (cuentaExistente.isPresent() && !cuentaExistente.get().getId().equals(cuentaPrecreada.getId())) {
            Usuario cuentaReal = cuentaExistente.get();
            if (Boolean.TRUE.equals(cuentaReal.getEsAdmin())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese Gmail pertenece a una cuenta administradora y no se puede fusionar");
            }
            if ((cuentaReal.getNombre() == null || cuentaReal.getNombre().isBlank())
                    && cuentaPrecreada.getNombre() != null && !cuentaPrecreada.getNombre().isBlank()) {
                cuentaReal.setNombre(cuentaPrecreada.getNombre());
            }

            profesionalRepository.transferirUsuario(cuentaPrecreada.getId(), cuentaReal);
            clasificadoRepository.transferirUsuario(cuentaPrecreada.getId(), cuentaReal);
            calificacionRepository.transferirUsuario(cuentaPrecreada.getId(), cuentaReal);
            usuarioRepository.save(cuentaReal);
            usuarioRepository.delete(cuentaPrecreada);
            resultado = cuentaReal;
            fusionada = true;
        } else {
            cuentaPrecreada.setEmail(email);
            if (cuentaPrecreada.getGoogleId() != null && cuentaPrecreada.getGoogleId().startsWith("precreated:")) {
                cuentaPrecreada.setGoogleId(null);
            }
            resultado = usuarioRepository.save(cuentaPrecreada);
        }

        registrar("Gmail vinculado a la cuenta de " + resultado.getNombre());
        publicarCambio("PROFESIONALES");
        publicarCambio("CLASIFICADOS");
        Map<String, Object> respuesta = usuarioDto(resultado);
        respuesta.put("fusionada", fusionada);
        return respuesta;
    }

    @Transactional
    @CacheEvict(value = {"profesionales", "clasificados"}, allEntries = true)
    public Map<String, Object> editarUsuario(Integer id, String nombre) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        String limpio = nombre == null ? "" : nombre.trim();
        if (limpio.isBlank() || limpio.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre es obligatorio y no puede superar 120 caracteres");
        }
        usuario.setNombre(limpio);
        Usuario actualizado = usuarioRepository.save(usuario);
        publicarCambio("PROFESIONALES");
        publicarCambio("CLASIFICADOS");
        return usuarioDto(actualizado);
    }

    @Transactional
    public Map<String, Object> cambiarRolAdmin(Integer id, Boolean esAdmin) {
        if (esAdmin == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe indicarse el nuevo rol");
        }
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        usuario.setEsAdmin(esAdmin);
        return usuarioDto(usuarioRepository.save(usuario));
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> asignarServicio(Integer id, String email, String nombre) {
        Profesional profesional = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Servicio no encontrado"));
        Usuario usuario = buscarOCrearUsuario(email, nombre);
        profesional.setUsuario(usuario);
        profesionalRepository.save(profesional);
        registrar("Servicio reasignado a " + usuario.getEmail() + ": " + profesional.getNombre());
        publicarCambio("PROFESIONALES");
        return Map.of(
                "id", id,
                "propietario", usuario.getNombre(),
                "propietarioId", usuario.getId(),
                "usuario", usuarioDto(usuario)
        );
    }

    @Transactional
    @CacheEvict(value = "clasificados", allEntries = true)
    public Map<String, Object> asignarProducto(Integer id, String email, String nombre) {
        Clasificado clasificado = clasificadoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado"));
        Usuario usuario = buscarOCrearUsuario(email, nombre);
        clasificado.setUsuario(usuario);
        clasificadoRepository.save(clasificado);
        registrar("Producto reasignado a " + usuario.getEmail() + ": " + clasificado.getTitulo());
        publicarCambio("CLASIFICADOS");
        return Map.of(
                "id", id,
                "vendedor", usuario.getNombre(),
                "vendedorId", usuario.getId(),
                "usuario", usuarioDto(usuario)
        );
    }

    private Usuario buscarOCrearUsuario(String emailRecibido, String nombre) {
        String email = normalizarEmail(emailRecibido);
        validarEmail(email);
        return usuarioRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            String nombreLimpio = nombre == null ? "" : nombre.trim();
            if (nombreLimpio.length() > 120) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre no puede superar 120 caracteres");
            }
            Usuario nuevo = new Usuario();
            nuevo.setEmail(email);
            nuevo.setNombre(nombreLimpio.isBlank() ? email : nombreLimpio);
            nuevo.setGoogleId("precreated:" + UUID.randomUUID());
            nuevo.setEsAdmin(false);
            nuevo.setSuspendido(false);
            return usuarioRepository.save(nuevo);
        });
    }

    private String normalizarEmail(String emailRecibido) {
        return emailRecibido == null ? "" : emailRecibido.trim().toLowerCase(Locale.ROOT);
    }

    private String crearEmailInternoUnico() {
        long timestamp = EMAIL_INTERNO_TIMESTAMP.updateAndGet(anterior ->
                Math.max(System.currentTimeMillis(), anterior + 1));
        String email = "sin-gmail-" + timestamp + "@redtrejo.local";
        while (usuarioRepository.existsByEmailIgnoreCase(email)) {
            timestamp++;
            email = "sin-gmail-" + timestamp + "@redtrejo.local";
        }
        EMAIL_INTERNO_TIMESTAMP.accumulateAndGet(timestamp, Math::max);
        return email;
    }

    private boolean esCuentaGestionada(String email) {
        return email != null && email.toLowerCase(Locale.ROOT).endsWith("@redtrejo.local");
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

    private void validarEmail(String email) {
        if (email.length() > 160 || !email.matches(EMAIL_VALIDO)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El correo electrónico no es válido");
        }
    }

    private Map<String, Object> usuarioDto(Usuario usuario) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("id", usuario.getId());
        datos.put("nombre", usuario.getNombre());
        datos.put("email", usuario.getEmail());
        datos.put("esAdmin", Boolean.TRUE.equals(usuario.getEsAdmin()));
        datos.put("suspendido", Boolean.TRUE.equals(usuario.getSuspendido()));
        datos.put("alta", usuario.getCreadoEn() != null ? usuario.getCreadoEn().format(FECHA_FMT) : "");
        return datos;
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> alternarPremium(Integer id) {
        Profesional p = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));
        boolean seraPremium = !"premium".equalsIgnoreCase(p.getPlan());
        LocalDate hoy = LocalDate.now(TareasProgramadasService.ZONA_CORDOBA);
        p.setPlan(seraPremium ? "premium" : "gratuito");
        p.setVerificado(seraPremium);
        p.setPremiumHasta(seraPremium ? hoy.plusMonths(1) : null);
        if (seraPremium) {
            p.setInteresPremium(false);
        }
        profesionalRepository.save(p);
        registrar(seraPremium
                ? "Plan Premium activado hasta " + p.getPremiumHasta() + ": " + p.getNombre()
                : "Premium quitado: " + p.getNombre());
        publicarCambio("PROFESIONALES");
        return respuestaPlanProfesional(p);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public PromocionAdminResponse actualizarPromocionProfesional(Integer id, PromocionAdminRequest datos) {
        Profesional profesional = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));
        String promocion = datos.promocion() == null ? "" : datos.promocion().trim();
        boolean activa = Boolean.TRUE.equals(datos.promoActiva()) && !promocion.isEmpty();

        profesional.setPromocion(promocion.isEmpty() ? null : promocion);
        profesional.setPromoActiva(activa);
        profesional.setPromoHasta(promocion.isEmpty() ? null : datos.promoHasta());
        profesionalRepository.save(profesional);

        registrar("Promoción actualizada: " + profesional.getNombre());
        publicarCambio("PROFESIONALES");
        return new PromocionAdminResponse(
                profesional.getId(),
                profesional.getPromocion(),
                Boolean.TRUE.equals(profesional.getPromoActiva()),
                profesional.getPromoHasta()
        );
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> configurarPremium(Integer id, Map<String, Object> body) {
        Profesional p = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));
        String accion = body != null && body.get("accion") != null
                ? String.valueOf(body.get("accion")).trim()
                : "renovar";
        LocalDate hoy = LocalDate.now(TareasProgramadasService.ZONA_CORDOBA);

        switch (accion) {
            case "quitar", "cancelar" -> {
                p.setPlan("gratuito");
                p.setVerificado(false);
                p.setPremiumHasta(null);
                profesionalRepository.save(p);
                registrar("Suscripción cancelada (Plan Profesional): " + p.getNombre());
            }
            case "sin_vencimiento" -> {
                p.setPlan("premium");
                p.setVerificado(true);
                p.setInteresPremium(false);
                p.setPremiumHasta(null);
                profesionalRepository.save(p);
                registrar("Plan Profesional permanente activado: " + p.getNombre());
            }
            case "fecha" -> {
                LocalDate nuevaFecha = parsearFechaOpcional(body != null ? body.get("vence") : null);
                p.setPlan("premium");
                p.setVerificado(true);
                p.setInteresPremium(false);
                p.setPremiumHasta(nuevaFecha);
                profesionalRepository.save(p);
                registrar(nuevaFecha != null
                        ? "Plan Profesional renovado hasta " + nuevaFecha + ": " + p.getNombre()
                        : "Plan Profesional permanente activado: " + p.getNombre());
            }
            default -> {
                int meses = leerMeses(body);
                LocalDate inicio = parsearFechaOpcional(body != null ? body.get("fechaInicio") : null);
                LocalDate base = inicio != null ? inicio : hoy;
                LocalDate nuevaFecha = base.plusMonths(meses);
                p.setPlan("premium");
                p.setVerificado(true);
                p.setInteresPremium(false);
                p.setPremiumHasta(nuevaFecha);
                profesionalRepository.save(p);
                registrar("Plan Profesional renovado hasta " + nuevaFecha + ": " + p.getNombre());
            }
        }

        publicarCambio("PROFESIONALES");
        return respuestaPlanProfesional(p);
    }

    private Map<String, Object> respuestaPlanProfesional(Profesional p) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", p.getId());
        resp.put("plan", p.getPlan());
        resp.put("verificado", Boolean.TRUE.equals(p.getVerificado()));
        resp.put("premiumHasta", p.getPremiumHasta() != null ? p.getPremiumHasta().toString() : null);
        return resp;
    }

    @Transactional
    public Map<String, Object> alternarSuspension(Integer usuarioId) {
        Usuario u = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        boolean nuevoEstado = !Boolean.TRUE.equals(u.getSuspendido());
        u.setSuspendido(nuevoEstado);
        usuarioRepository.save(u);
        registrar((nuevoEstado ? "Cuenta suspendida: " : "Cuenta reactivada: ") + u.getNombre());
        return Map.of("id", usuarioId, "suspendido", nuevoEstado);
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public void eliminarResena(Integer resenaId) {
        Calificacion c = calificacionRepository.findById(resenaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reseña no encontrada"));
        String autor = c.getNombreAutor() != null ? c.getNombreAutor() : "vecino anónimo";
        calificacionRepository.delete(c);
        registrar("Reseña eliminada (de " + autor + ")");
        publicarCambio("PROFESIONALES");
    }

    @Transactional
    @CacheEvict(value = "banners", allEntries = true)
    public BannerDto guardarBanner(Integer id, BannerRequest datos) {
        LocalDate hoy = LocalDate.now(TareasProgramadasService.ZONA_CORDOBA);
        Banner b = (id != null)
                ? bannerRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner no encontrado"))
                : new Banner();
        if (id == null) {
            b.setPosicion(bannerRepository.findAll().stream()
                    .mapToInt(banner -> banner.getPosicion() != null ? banner.getPosicion() : 0)
                    .max()
                    .orElse(0) + 1);
        }
        b.setAnunciante(datos.anunciante() == null || datos.anunciante().isBlank()
                ? (b.getAnunciante() == null ? "Comercio local" : b.getAnunciante())
                : datos.anunciante().trim());
        b.setTitulo(datos.titulo() == null || datos.titulo().isBlank()
                ? (b.getTitulo() == null ? "Promoción" : b.getTitulo())
                : datos.titulo().trim());
        b.setDetalle(datos.detalle());
        b.setEtiqueta(datos.etiqueta());
        b.setSub(datos.sub());
        b.setDescripcion(datos.descripcion());
        b.setCondiciones(datos.condiciones());
        b.setWhatsapp(datos.whatsapp());
        b.setImagen(datos.imagen());
        if (datos.modoApertura() != null) {
            b.setModoApertura(datos.modoApertura());
        } else if (b.getModoApertura() == null || b.getModoApertura().isBlank()) {
            b.setModoApertura("perfil");
        }
        if (datos.profesionalId() != null) {
            String profesionalId = datos.profesionalId().trim();
            if (profesionalId.isEmpty()) {
                b.setProfesional(null);
            } else {
                Integer idProfesional;
                try {
                    idProfesional = Integer.valueOf(profesionalId);
                } catch (NumberFormatException error) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La publicación asociada no es válida");
                }
                Profesional profesional = profesionalRepository.findById(idProfesional)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional asociado no encontrado"));
                b.setProfesional(profesional);
            }
        }
        b.setVence(datos.vence() != null
                ? datos.vence()
                : b.getVence() != null ? b.getVence() : hoy.plusMonths(1));
        if (b.getActivo() == null) b.setActivo(true);
        Banner guardado = bannerRepository.save(b);
        registrar((id != null ? "Patrocinio editado: " : "Nuevo patrocinio: ") + guardado.getAnunciante());
        publicarCambio("BANNERS");
        return BannerDto.desde(guardado);
    }

    @Transactional
    @CacheEvict(value = "banners", allEntries = true)
    public List<BannerDto> reordenarBanners(List<Integer> ids) {
        List<Banner> banners = bannerRepository.findAllByOrderByPosicionAscIdAsc();
        Set<Integer> idsSolicitados = ids == null ? Set.of() : new HashSet<>(ids);
        Set<Integer> idsExistentes = banners.stream().map(banner -> banner.getId()).collect(Collectors.toSet());
        if (ids == null || idsSolicitados.size() != ids.size() || !idsSolicitados.equals(idsExistentes)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El orden de publicidades no es válido");
        }

        Map<Integer, Banner> porId = banners.stream().collect(Collectors.toMap(banner -> banner.getId(), banner -> banner));
        List<Banner> ordenados = new ArrayList<>(ids.size());
        for (int indice = 0; indice < ids.size(); indice++) {
            Banner banner = porId.get(ids.get(indice));
            banner.setPosicion(indice + 1);
            ordenados.add(banner);
        }
        bannerRepository.saveAll(ordenados);
        registrar("Orden de publicidades actualizado");
        publicarCambio("BANNERS");
        return ordenados.stream().map(BannerDto::desde).toList();
    }

    @Transactional
    @CacheEvict(value = "banners", allEntries = true)
    public Map<String, Object> alternarBanner(Integer id) {
        LocalDate hoy = LocalDate.now(TareasProgramadasService.ZONA_CORDOBA);
        Banner b = bannerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner no encontrado"));
        boolean nuevoEstado = !Boolean.TRUE.equals(b.getActivo());
        b.setActivo(nuevoEstado);
        if (nuevoEstado && (b.getVence() == null || b.getVence().isBefore(hoy))) {
            b.setVence(hoy.plusMonths(1));
        }
        bannerRepository.save(b);
        registrar((nuevoEstado ? "Patrocinio activado: " : "Patrocinio pausado: ") + b.getAnunciante());
        publicarCambio("BANNERS");
        return Map.of(
                "id", id,
                "activo", nuevoEstado,
                "vence", b.getVence() != null ? b.getVence().toString() : ""
        );
    }

    @Transactional
    @CacheEvict(value = "banners", allEntries = true)
    public BannerDto extenderBanner(Integer id, Map<String, Object> body) {
        LocalDate hoy = LocalDate.now(TareasProgramadasService.ZONA_CORDOBA);
        Banner b = bannerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner no encontrado"));
        String accion = body != null && body.get("accion") != null
                ? String.valueOf(body.get("accion")).trim()
                : "renovar";

        switch (accion) {
            case "cancelar", "quitar" -> {
                b.setActivo(false);
                b.setVence(hoy.minusDays(1));
                Banner guardado = bannerRepository.save(b);
                registrar("Publicidad cancelada: " + b.getAnunciante());
                publicarCambio("BANNERS");
                return BannerDto.desde(guardado);
            }
            case "sin_vencimiento" -> {
                b.setActivo(true);
                b.setVence(LocalDate.of(2099, 12, 31));
                Banner guardado = bannerRepository.save(b);
                registrar("Publicidad activada sin vencimiento: " + b.getAnunciante());
                publicarCambio("BANNERS");
                return BannerDto.desde(guardado);
            }
            case "fecha" -> {
                LocalDate nuevaFecha = parsearFechaOpcional(body != null ? body.get("vence") : null);
                if (nuevaFecha == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indicá la fecha de vencimiento");
                }
                b.setActivo(true);
                b.setVence(nuevaFecha);
                Banner guardado = bannerRepository.save(b);
                registrar("Publicidad renovada hasta " + nuevaFecha + ": " + b.getAnunciante());
                publicarCambio("BANNERS");
                return BannerDto.desde(guardado);
            }
            default -> {
                int meses = leerMeses(body);
                LocalDate inicio = parsearFechaOpcional(body != null ? body.get("fechaInicio") : null);
                LocalDate base = inicio != null ? inicio : hoy;
                LocalDate nuevaFecha = base.plusMonths(meses);
                b.setActivo(true);
                b.setVence(nuevaFecha);
                Banner guardado = bannerRepository.save(b);
                registrar("Publicidad renovada hasta " + nuevaFecha + ": " + b.getAnunciante());
                publicarCambio("BANNERS");
                return BannerDto.desde(guardado);
            }
        }
    }

    private int leerMeses(Map<String, Object> body) {
        if (body != null && body.get("meses") instanceof Number n) {
            return Math.max(1, Math.min(24, n.intValue()));
        }
        return 1;
    }

    private LocalDate parsearFechaOpcional(Object valor) {
        if (valor == null) return null;
        String texto = String.valueOf(valor).trim();
        if (texto.isEmpty()) return null;
        try {
            return LocalDate.parse(texto);
        } catch (DateTimeParseException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fecha no válida");
        }
    }

    @Transactional
    @CacheEvict(value = "pueblo", allEntries = true)
    public Farmacia guardarFarmaciaHoy(Farmacia datos) {
        Farmacia f = farmaciaRepository.save(datos);
        TurnoFarmacia turno = new TurnoFarmacia();
        turno.setFecha(LocalDate.now());
        turno.setFarmacia(f);
        turnoFarmaciaRepository.save(turno);
        registrar("Farmacia de turno: " + f.getNombre());
        publicarCambio("PUEBLO");
        return f;
    }

    @Transactional
    @CacheEvict(value = "pueblo", allEntries = true)
    public void guardarColectivos(PuebloResponse.ColectivosDto body) {
        colectivoRepository.deleteAll();
        List<Colectivo> nuevos = new ArrayList<>();
        if (body.entrada() != null) {
            for (var item : body.entrada()) {
                Colectivo c = new Colectivo();
                c.setSentido("entrada");
                c.setHora(LocalTime.parse(item.hora()));
                c.setCiudad(item.origen());
                c.setDias("lunes_a_viernes");
                nuevos.add(c);
            }
        }
        if (body.salida() != null) {
            for (var item : body.salida()) {
                Colectivo c = new Colectivo();
                c.setSentido("salida");
                c.setHora(LocalTime.parse(item.hora()));
                c.setCiudad(item.destino());
                c.setDias("lunes_a_viernes");
                nuevos.add(c);
            }
        }
        colectivoRepository.saveAll(nuevos);
        registrar("Horarios de colectivos actualizados");
        publicarCambio("PUEBLO");
    }

    @Transactional
    @CacheEvict(value = "pueblo", allEntries = true)
    public List<Emergencia> guardarEmergencias(List<Emergencia> lista) {
        emergenciaRepository.deleteAll();
        List<Emergencia> nuevas = new ArrayList<>();
        int orden = 1;
        for (Emergencia item : lista) {
            Emergencia e = new Emergencia();
            e.setNombre(item.getNombre());
            e.setTelefono(item.getTelefono());
            e.setOrden(orden++);
            nuevas.add(e);
        }
        List<Emergencia> guardadas = emergenciaRepository.saveAll(nuevas);
        registrar("Teléfonos S.O.S actualizados");
        publicarCambio("PUEBLO");
        return guardadas;
    }

    private void publicarCambio(String tipo) {
        eventPublisher.publishEvent(new RecursoActualizadoEvent(tipo));
    }
}
