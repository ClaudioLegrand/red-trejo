package com.redtrejo.server.config;

import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.repository.UsuarioRepository;
import com.redtrejo.server.service.JwtService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.core.annotation.Order;

import java.io.IOException;

@Component
@Order(2)
public class JwtFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    public JwtFilter(JwtService jwtService, UsuarioRepository usuarioRepository) {
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();

        // Dejar pasar preflight CORS, login, lecturas públicas y conteo de clics en banners
        if ("OPTIONS".equalsIgnoreCase(method)
                || path.startsWith("/api/auth")
                || ("GET".equalsIgnoreCase(method) && !path.startsWith("/api/admin") && !path.startsWith("/api/perfil"))
                || ("POST".equalsIgnoreCase(method) && (
                        path.matches("^/api/banners/\\d+/clic$")
                                || path.equals("/api/metricas/evento")))) {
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
            Integer usuarioId = Integer.valueOf(claims.getSubject());

            Usuario usuario = usuarioRepository.findById(usuarioId).orElse(null);
            if (usuario == null) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Usuario inexistente");
                return;
            }

            if (Boolean.TRUE.equals(usuario.getSuspendido())) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Cuenta suspendida");
                return;
            }

            if (path.startsWith("/api/admin") && !Boolean.TRUE.equals(usuario.getEsAdmin())) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Requiere permisos de administrador");
                return;
            }

            request.setAttribute("usuarioId", usuario.getId());
            filterChain.doFilter(request, response);
        } catch (Exception e) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token inválido o expirado");
        }
    }
}