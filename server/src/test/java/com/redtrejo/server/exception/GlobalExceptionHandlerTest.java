package com.redtrejo.server.exception;

import org.junit.jupiter.api.Test;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void responde415CuandoElTipoDeContenidoNoEstaSoportado() {
        var response = handler.manejarTipoDeContenidoNoSoportado(
                new HttpMediaTypeNotSupportedException("multipart/form-data"));

        assertEquals(415, response.getStatusCode().value());
    }

    @Test
    void responde413CuandoSeSuperaElLimiteDeCarga() {
        var response = handler.manejarArchivoDemasiadoGrande(
                new MaxUploadSizeExceededException(5L * 1024 * 1024));

        assertEquals(413, response.getStatusCode().value());
    }
}
