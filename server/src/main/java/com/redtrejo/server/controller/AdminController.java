package com.redtrejo.server.controller;

import com.redtrejo.server.dto.BannerDto;
import com.redtrejo.server.dto.BannerRequest;
import com.redtrejo.server.dto.PromocionAdminRequest;
import com.redtrejo.server.dto.PromocionAdminResponse;
import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.entity.Emergencia;
import com.redtrejo.server.entity.Farmacia;
import com.redtrejo.server.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/datos")
    public Map<String, Object> obtenerTodo() {
        return adminService.obtenerTodoAdmin();
    }

    @PostMapping("/usuarios")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crearUsuario(@RequestBody Map<String, String> body) {
        return adminService.crearOEncontrarUsuario(body == null ? null : body.get("nombre"), body == null ? null : body.get("email"));
    }

    @PatchMapping("/usuarios/{id}")
    public Map<String, Object> editarUsuario(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        return adminService.editarUsuario(id, body == null ? null : body.get("nombre"));
    }

    @PutMapping("/usuarios/{id}/email")
    public Map<String, Object> vincularEmail(
            @PathVariable Integer id,
            @RequestBody Map<String, String> body,
            HttpServletRequest request
    ) {
        Object usuarioAutenticado = request.getAttribute("usuarioId");
        Integer administradorId = usuarioAutenticado instanceof Integer valor ? valor : null;
        return adminService.vincularEmail(id, body == null ? null : body.get("email"), administradorId);
    }

    @PatchMapping("/usuarios/{id}/admin")
    public Map<String, Object> cambiarRolAdmin(@PathVariable Integer id, @RequestBody Map<String, Boolean> body) {
        return adminService.cambiarRolAdmin(id, body == null ? null : body.get("esAdmin"));
    }

    @PatchMapping("/servicios/{id}/asignar")
    public Map<String, Object> asignarServicio(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        return adminService.asignarServicio(id, body == null ? null : body.get("email"), body == null ? null : body.get("nombre"));
    }

    @PatchMapping("/productos/{id}/asignar")
    public Map<String, Object> asignarProducto(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        return adminService.asignarProducto(id, body == null ? null : body.get("email"), body == null ? null : body.get("nombre"));
    }

    @PatchMapping("/profesionales/{id}/premium")
    public Map<String, Object> alternarPremium(@PathVariable Integer id) {
        return adminService.alternarPremium(id);
    }

    @PatchMapping("/profesionales/{id}/plan")
    public Map<String, Object> configurarPremium(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        return adminService.configurarPremium(id, body);
    }

    @PatchMapping("/profesionales/{id}/promocion")
    public PromocionAdminResponse actualizarPromocionProfesional(
            @PathVariable Integer id,
            @Valid @RequestBody PromocionAdminRequest promocion
    ) {
        return adminService.actualizarPromocionProfesional(id, promocion);
    }

    @PatchMapping("/banners/{id}/extender")
    public BannerDto extenderBanner(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        return adminService.extenderBanner(id, body);
    }

    @PatchMapping("/usuarios/{id}/suspendido")
    public Map<String, Object> alternarSuspension(@PathVariable Integer id) {
        return adminService.alternarSuspension(id);
    }

    @DeleteMapping("/resenas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarResena(@PathVariable Integer id) {
        adminService.eliminarResena(id);
    }

    @PostMapping("/banners")
    @ResponseStatus(HttpStatus.CREATED)
    public BannerDto crearBanner(@Valid @RequestBody BannerRequest banner) {
        return adminService.guardarBanner(null, banner);
    }

    @PutMapping("/banners/{id}")
    public BannerDto editarBanner(@PathVariable Integer id, @Valid @RequestBody BannerRequest banner) {
        return adminService.guardarBanner(id, banner);
    }

    @PatchMapping("/banners/reordenar")
    public List<BannerDto> reordenarBanners(@RequestBody List<Integer> ids) {
        return adminService.reordenarBanners(ids);
    }

    @PatchMapping("/banners/{id}/activo")
    public Map<String, Object> alternarBanner(@PathVariable Integer id) {
        return adminService.alternarBanner(id);
    }

    @PutMapping("/pueblo/farmacia")
    public Farmacia guardarFarmacia(@RequestBody Farmacia farmacia) {
        return adminService.guardarFarmaciaHoy(farmacia);
    }

    @PutMapping("/pueblo/colectivos")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void guardarColectivos(@RequestBody PuebloResponse.ColectivosDto colectivos) {
        adminService.guardarColectivos(colectivos);
    }

    @PutMapping("/pueblo/emergencias")
    public List<Emergencia> guardarEmergencias(@RequestBody List<Emergencia> emergencias) {
        return adminService.guardarEmergencias(emergencias);
    }
}