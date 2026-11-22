package com.redtrejo.server.controller;

import com.redtrejo.server.dto.PuebloResponse;
import com.redtrejo.server.entity.Banner;
import com.redtrejo.server.entity.Emergencia;
import com.redtrejo.server.entity.Farmacia;
import com.redtrejo.server.service.AdminService;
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

    @PatchMapping("/profesionales/{id}/premium")
    public Map<String, Object> alternarPremium(@PathVariable Integer id) {
        return adminService.alternarPremium(id);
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
    public Banner crearBanner(@RequestBody Banner banner) {
        return adminService.guardarBanner(null, banner);
    }

    @PutMapping("/banners/{id}")
    public Banner editarBanner(@PathVariable Integer id, @RequestBody Banner banner) {
        return adminService.guardarBanner(id, banner);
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