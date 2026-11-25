package com.redtrejo.server.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.redtrejo.server.entity.Usuario;
import com.redtrejo.server.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {

    private final GoogleIdTokenVerifier verifier;
    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;
    private final AdminService adminService;

    public AuthService(
            @Value("${app.google.client-id}") String googleClientId,
            UsuarioRepository usuarioRepository,
            JwtService jwtService,
            AdminService adminService
    ) {
        this.verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(Collections.singletonList(googleClientId))
                .build();
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
        this.adminService = adminService;
    }

    @Transactional
    public Map<String, Object> loginConGoogle(String credential) {
        GoogleIdToken idToken;
        try {
            idToken = verifier.verify(credential);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token de Google inválido");
        }

        if (idToken == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "No se pudo verificar la cuenta de Google");
        }

        GoogleIdToken.Payload payload = idToken.getPayload();
        String email = payload.getEmail() == null ? null : payload.getEmail().trim().toLowerCase(Locale.ROOT);
        String nombre = (String) payload.get("name");
        String googleId = payload.getSubject();

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            Usuario nuevo = new Usuario();
            nuevo.setEmail(email);
            nuevo.setNombre(nombre != null && !nombre.isBlank() ? nombre : email);
            nuevo.setGoogleId(googleId);
            nuevo.setEsAdmin(false);
            nuevo.setSuspendido(false);
            Usuario guardado = usuarioRepository.save(nuevo);
            adminService.registrar("Nuevo usuario registrado: " + guardado.getNombre());
            return guardado;
        });

        if (usuario.getGoogleId() == null || usuario.getGoogleId().startsWith("precreated:")) {
            usuario.setGoogleId(googleId);
            if (usuario.getNombre() == null || usuario.getNombre().isBlank() || usuario.getNombre().equals(usuario.getEmail())) {
                usuario.setNombre(nombre != null && !nombre.isBlank() ? nombre : usuario.getEmail());
            }
            usuarioRepository.save(usuario);
        }

        if (Boolean.TRUE.equals(usuario.getSuspendido())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta está suspendida");
        }

        String token = jwtService.generarToken(usuario);

        Map<String, Object> userDto = new LinkedHashMap<>();
        userDto.put("id", usuario.getId());
        userDto.put("nombre", usuario.getNombre());
        userDto.put("email", usuario.getEmail());
        userDto.put("esAdmin", Boolean.TRUE.equals(usuario.getEsAdmin()));

        return Map.of("token", token, "usuario", userDto);
    }
}