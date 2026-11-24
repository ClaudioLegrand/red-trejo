package com.redtrejo.server.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Order(1)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_PETICIONES_POR_MINUTO = 20;
    private static final long VENTANA_MS = 60_000L;
    private static final int MAX_IPS_EN_MEMORIA = 2_000;

    private final ConcurrentHashMap<String, Deque<Long>> historialPorIp = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String method = request.getMethod();

        // Solo limitamos escritura (POST, PUT, PATCH, DELETE); los GET públicos pasan libres
        if ("GET".equalsIgnoreCase(method) || "OPTIONS".equalsIgnoreCase(method)) {
            filterChain.doFilter(request, response);
            return;
        }

        String ip = obtenerIpCliente(request);
        long ahora = System.currentTimeMillis();

        // Protección de RAM para el límite -Xmx300m en Render
        if (historialPorIp.size() > MAX_IPS_EN_MEMORIA) {
            historialPorIp.clear();
        }

        Deque<Long> tiempos = historialPorIp.computeIfAbsent(ip, k -> new ArrayDeque<>());

        synchronized (tiempos) {
            while (!tiempos.isEmpty() && (ahora - tiempos.peekFirst()) > VENTANA_MS) {
                tiempos.pollFirst();
            }

            if (tiempos.size() >= MAX_PETICIONES_POR_MINUTO) {
                response.setStatus(429);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"error\":\"Demasiadas peticiones. Esperá un minuto.\"}");
                return;
            }

            tiempos.addLast(ahora);
        }

        filterChain.doFilter(request, response);
    }

    private String obtenerIpCliente(HttpServletRequest request) {
        // Render reenvía la IP real del usuario en X-Forwarded-For
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}