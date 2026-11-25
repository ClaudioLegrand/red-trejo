package com.redtrejo.server.service;

import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.dto.ClasificadoDto;
import com.redtrejo.server.dto.ProfesionalDto;
import com.redtrejo.server.entity.*;
import com.redtrejo.server.repository.*;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.cache.annotation.CacheEvict;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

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
            ApplicationEventPublisher eventPublisher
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
    }

    public void registrar(String texto) {
        registroRepository.save(new RegistroActividad(texto));
    }

    // Trae todo junto para el Panel Admin y para que "Mi Perfil" vea también los pausados
    public Map<String, Object> obtenerTodoAdmin() {
        var usuarios = usuarioRepository.findAll().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("nombre", u.getNombre());
            m.put("email", u.getEmail());
            m.put("alta", u.getCreadoEn() != null ? u.getCreadoEn().format(FECHA_FMT) : "");
            m.put("suspendido", Boolean.TRUE.equals(u.getSuspendido()));
            return m;
        }).toList();

        Map<Integer, List<String>> fotosProf = profesionalFotoRepository.findAllByOrderByPosicionAsc().stream()
                .collect(Collectors.groupingBy(f -> f.getProfesional().getId(),
                        Collectors.mapping(ProfesionalFoto::getUrl, Collectors.toList())));

        Map<Integer, List<ProfesionalDto.ResenaDto>> resenasPorProf = calificacionRepository.findAllByOrderByCreadoEnDesc().stream()
                .collect(Collectors.groupingBy(c -> c.getProfesional().getId(),
                        Collectors.mapping(c -> new ProfesionalDto.ResenaDto(
                                c.getId(), c.getNombreAutor(), c.getEstrellas(), c.getComentario(),
                                c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null
                        ), Collectors.toList())));

        List<ProfesionalDto> profesionales = profesionalRepository.findAllConRelaciones().stream()
                .map(p -> new ProfesionalDto(
                        p.getId(), p.getCategoria().getSlug(), p.getCategoria().getNombre(),
                        p.getNombre(), p.getTelefono(), p.getWhatsapp(), p.getDescripcion(),
                        p.getDireccion(), p.getHorarios(), p.getDisponibilidad(),
                        Boolean.TRUE.equals(p.getUrgencias24()), p.getPlan(),
                        Boolean.TRUE.equals(p.getVerificado()),
                        p.getPromedioEstrellas() != null ? p.getPromedioEstrellas().doubleValue() : 0.0,
                        p.getTotalCalificaciones() != null ? p.getTotalCalificaciones() : 0,
                        Boolean.TRUE.equals(p.getActivo()),
                        p.getUsuario() != null ? p.getUsuario().getNombre() : null,
                        fotosProf.getOrDefault(p.getId(), List.of()),
                        resenasPorProf.getOrDefault(p.getId(), List.of())
                )).toList();

        Map<Integer, List<String>> fotosClas = clasificadoFotoRepository.findAllByOrderByPosicionAsc().stream()
                .collect(Collectors.groupingBy(f -> f.getClasificado().getId(),
                        Collectors.mapping(ClasificadoFoto::getUrl, Collectors.toList())));

        List<ClasificadoDto> clasificados = clasificadoRepository.findAllConRelaciones().stream()
                .map(c -> {
                    List<String> fotos = fotosClas.getOrDefault(c.getId(), List.of());
                    return new ClasificadoDto(
                            c.getId(), c.getCategoria().getSlug(), c.getCategoria().getNombre(),
                            c.getTitulo(), c.getPrecio(), c.getEstado(), c.getBarrio(),
                            c.getDescripcion(), c.getWhatsapp(), Boolean.TRUE.equals(c.getActivo()),
                            c.getCreadoEn() != null ? c.getCreadoEn().format(FECHA_FMT) : null,
                            c.getUsuario().getNombre(),
                            fotos.isEmpty() ? null : fotos.get(0), fotos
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
        resp.put("usuarios", usuarios);
        resp.put("profesionales", profesionales);
        resp.put("clasificados", clasificados);
        resp.put("patrocinios", bannerRepository.findAll());
        resp.put("registros", registros);
        return resp;
    }

    @Transactional
    @CacheEvict(value = "profesionales", allEntries = true)
    public Map<String, Object> alternarPremium(Integer id) {
        Profesional p = profesionalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profesional no encontrado"));
        boolean seraPremium = !"premium".equals(p.getPlan());
        p.setPlan(seraPremium ? "premium" : "gratuito");
        p.setVerificado(seraPremium);
        profesionalRepository.save(p);
        registrar((seraPremium ? "Cliente Premium activado: " : "Premium quitado: ") + p.getNombre());
        publicarCambio("PROFESIONALES");
        return Map.of("id", id, "plan", p.getPlan(), "verificado", seraPremium);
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
    public Banner guardarBanner(Integer id, Banner datos) {
        Banner b = (id != null)
                ? bannerRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner no encontrado"))
                : new Banner();
        b.setAnunciante(datos.getAnunciante());
        b.setTitulo(datos.getTitulo());
        b.setDetalle(datos.getDetalle());
        b.setEtiqueta(datos.getEtiqueta());
        b.setSub(datos.getSub());
        b.setDescripcion(datos.getDescripcion());
        b.setCondiciones(datos.getCondiciones());
        b.setWhatsapp(datos.getWhatsapp());
        b.setVence(datos.getVence());
        if (b.getActivo() == null) b.setActivo(true);
        Banner guardado = bannerRepository.save(b);
        registrar((id != null ? "Patrocinio editado: " : "Nuevo patrocinio: ") + guardado.getAnunciante());
        publicarCambio("BANNERS");
        return guardado;
    }

    @Transactional
    @CacheEvict(value = "banners", allEntries = true)
    public Map<String, Object> alternarBanner(Integer id) {
        Banner b = bannerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner no encontrado"));
        boolean nuevoEstado = !Boolean.TRUE.equals(b.getActivo());
        b.setActivo(nuevoEstado);
        bannerRepository.save(b);
        registrar((nuevoEstado ? "Patrocinio activado: " : "Patrocinio pausado: ") + b.getAnunciante());
        publicarCambio("BANNERS");
        return Map.of("id", id, "activo", nuevoEstado);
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
