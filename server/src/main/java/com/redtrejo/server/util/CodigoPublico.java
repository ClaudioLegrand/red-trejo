package com.redtrejo.server.util;

import java.text.Normalizer;
import java.util.Locale;
import java.security.SecureRandom;
import java.util.function.Predicate;

public final class CodigoPublico {

    private static final String ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom ALEATORIO = new SecureRandom();
    private static final int MAX_INTENTOS = 12;

    private CodigoPublico() {}

    public static String generar(String nombre, Predicate<String> existe) {
        String base = slugificar(nombre);
        for (int intento = 0; intento < MAX_INTENTOS; intento++) {
            String codigo = base + "-" + sufijoAleatorio();
            if (!existe.test(codigo)) return codigo;
        }
        throw new IllegalStateException("No se pudo generar un código público único.");
    }

    static String slugificar(String nombre) {
        String normalizado = Normalizer.normalize(
                nombre == null ? "" : nombre.trim(),
                Normalizer.Form.NFD
        ).replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT);
        String base = normalizado.replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (base.isBlank()) base = "publicacion";
        if (base.length() > 100) {
            base = base.substring(0, 100).replaceAll("-+$", "");
        }
        return base;
    }

    private static String sufijoAleatorio() {
        StringBuilder sufijo = new StringBuilder(8);
        for (int i = 0; i < 8; i++) {
            sufijo.append(ALFABETO.charAt(ALEATORIO.nextInt(ALFABETO.length())));
        }
        return sufijo.toString();
    }
}
