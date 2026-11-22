package com.redtrejo.server.controller;

import com.redtrejo.server.service.AuthService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/google")
    public Map<String, Object> loginGoogle(@RequestBody Map<String, String> body) {
        String credential = body.get("credential");
        return authService.loginConGoogle(credential);
    }
}