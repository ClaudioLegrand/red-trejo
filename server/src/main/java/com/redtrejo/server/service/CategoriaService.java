package com.redtrejo.server.service;

import com.redtrejo.server.entity.Categoria;
import com.redtrejo.server.repository.CategoriaRepository;
import org.springframework.stereotype.Service;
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
}