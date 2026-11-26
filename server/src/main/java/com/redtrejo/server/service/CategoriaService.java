package com.redtrejo.server.service;

import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.repository.CategoriaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    public List<Categoria> obtenerActivas() {
        return categoriaRepository.findByActivaTrueOrderByTipoAscOrdenAsc();
    }

    public Categoria obtenerParaPublicacion(
            String tipo,
            String slug,
            String nombrePersonalizado,
            String mensajeCategoriaInvalida
    ) {
        if (nombrePersonalizado != null && !nombrePersonalizado.isBlank()) {
            if (nombrePersonalizado.trim().length() > 60) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La categoría personalizada no puede superar 60 caracteres");
            }
            return obtenerCategoriaGeneral(tipo);
        }

        return categoriaRepository.findByTipoAndSlug(tipo, slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, mensajeCategoriaInvalida));
    }

    private Categoria obtenerCategoriaGeneral(String tipo) {
        List<String> slugsPreferidos = "servicio".equals(tipo)
                ? List.of("otros", "varios", "otros-servicios")
                : List.of("varios", "otros");
        for (String slugGeneral : slugsPreferidos) {
            var existente = categoriaRepository.findByTipoAndSlug(tipo, slugGeneral);
            if (existente.isPresent()) {
                Categoria categoria = existente.get();
                if (!Boolean.TRUE.equals(categoria.getActiva())) {
                    categoria.setActiva(true);
                    return categoriaRepository.save(categoria);
                }
                return categoria;
            }
        }

        String slugGeneral = "servicio".equals(tipo) ? "otros" : "varios";
        Categoria categoria = new Categoria();
        categoria.setTipo(tipo);
        categoria.setGrupo("servicio".equals(tipo) ? "Otros servicios" : "Otros");
        categoria.setSlug(slugGeneral);
        categoria.setNombre("servicio".equals(tipo) ? "Otros" : "Varios");
        categoria.setIcono("servicio".equals(tipo) ? "briefcase" : "tag");
        categoria.setOrden(999);
        categoria.setActiva(true);
        return categoriaRepository.save(categoria);
    }
}