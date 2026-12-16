package com.redtrejo.server.service;

import com.redtrejo.server.entity.Banner;
import com.redtrejo.server.entity.Profesional;
import com.redtrejo.server.entity.RegistroActividad;
import com.redtrejo.server.event.RecursoActualizadoEvent;
import com.redtrejo.server.repository.BannerRepository;
import com.redtrejo.server.repository.ProfesionalRepository;
import com.redtrejo.server.repository.RegistroActividadRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
public class TareasProgramadasService {

    public static final ZoneId ZONA_CORDOBA = ZoneId.of("America/Argentina/Cordoba");

    private final ProfesionalRepository profesionalRepository;
    private final BannerRepository bannerRepository;
    private final RegistroActividadRepository registroRepository;
    private final CacheManager cacheManager;
    private final ApplicationEventPublisher eventPublisher;

    public TareasProgramadasService(
            ProfesionalRepository profesionalRepository,
            BannerRepository bannerRepository,
            RegistroActividadRepository registroRepository,
            CacheManager cacheManager,
            ApplicationEventPublisher eventPublisher
    ) {
        this.profesionalRepository = profesionalRepository;
        this.bannerRepository = bannerRepository;
        this.registroRepository = registroRepository;
        this.cacheManager = cacheManager;
        this.eventPublisher = eventPublisher;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void verificarAlIniciar() {
        ejecutarBarridoVencimientos();
    }

    @Scheduled(cron = "0 5 0 * * *", zone = "America/Argentina/Cordoba")
    @Scheduled(cron = "0 0 * * * *", zone = "America/Argentina/Cordoba")
    @Transactional
    public void verificarPeriodicamente() {
        ejecutarBarridoVencimientos();
    }

    private void ejecutarBarridoVencimientos() {
        LocalDate hoy = LocalDate.now(ZONA_CORDOBA);

        List<Profesional> vencidosPremium = profesionalRepository.findAll().stream()
                .filter(p -> "premium".equalsIgnoreCase(p.getPlan())
                        && p.getPremiumHasta() != null
                        && p.getPremiumHasta().isBefore(hoy))
                .toList();

        if (!vencidosPremium.isEmpty()) {
            for (Profesional p : vencidosPremium) {
                p.setPlan("gratuito");
                p.setVerificado(false);
                p.setPremiumHasta(null);
                profesionalRepository.save(p);
                registroRepository.save(new RegistroActividad("Plan Premium vencido automáticamente: " + p.getNombre()));
            }
            limpiarCache("profesionales");
            eventPublisher.publishEvent(new RecursoActualizadoEvent("PROFESIONALES"));
        }

        List<Banner> bannersVencidos = bannerRepository.findAll().stream()
                .filter(b -> Boolean.TRUE.equals(b.getActivo())
                        && b.getVence() != null
                        && b.getVence().isBefore(hoy))
                .toList();

        if (!bannersVencidos.isEmpty()) {
            for (Banner b : bannersVencidos) {
                b.setActivo(false);
                bannerRepository.save(b);
                registroRepository.save(new RegistroActividad("Publicidad vencida automáticamente: " + b.getAnunciante()));
            }
            limpiarCache("banners");
            eventPublisher.publishEvent(new RecursoActualizadoEvent("BANNERS"));
        }
    }

    private void limpiarCache(String nombre) {
        Cache cache = cacheManager.getCache(nombre);
        if (cache != null) {
            cache.clear();
        }
    }
}