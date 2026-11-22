package com.redtrejo.server.config;

import com.redtrejo.server.service.JwtService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();

        // Dejar pasar preflight CORS, login y lecturas públicas (GET fuera de /api/admin)
        if ("OPTIONS".equalsIgnoreCase(method)
                || path.startsWith("/api/auth")
                || ("GET".equalsIgnoreCase(method) && !path.startsWith("/api/admin"))) {
            filterChain.doFilter(request, response);
            return;
        }

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Falta token de sesión");
            return;
        }

        try {
            String token = header.substring(7);
            Claims claims = jwtService.validarToken(token);

            if (path.startsWith("/api/admin") && !Boolean.TRUE.equals(claims.get("esAdmin", Boolean.class))) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Requiere permisos de administrador");
                return;
            }

            request.setAttribute("usuarioId", Integer.valueOf(claims.getSubject()));
            filterChain.doFilter(request, response);
        } catch (Exception e) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token inválido o expirado");
        }
    }
}