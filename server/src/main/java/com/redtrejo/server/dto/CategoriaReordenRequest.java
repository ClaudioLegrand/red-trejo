package com.redtrejo.server.dto;

import java.util.List;

public record CategoriaReordenRequest(String contexto, List<Integer> ids) {}
