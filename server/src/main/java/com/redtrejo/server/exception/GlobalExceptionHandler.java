package com.redtrejo.server.exception;

import java.nio.file.AccessDeniedException;
import java.util.NoSuchElementException;

import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.OptimisticLockException;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private static final String MENSAJE_VALIDACION = "Revisá los datos ingresados y volvé a intentar.";
    private static final String MENSAJE_FORMATO = "Los datos enviados no tienen un formato válido.";

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> manejarResponseStatus(ResponseStatusException ex) {
        return respuesta(ex.getStatusCode(), ex.getReason());
    }

    @ExceptionHandler({
        ObjectOptimisticLockingFailureException.class,
        OptimisticLockException.class
    })
    public ResponseEntity<ErrorResponse> manejarConflictoOptimista(Exception ex) {
        return respuesta(HttpStatus.CONFLICT, "Otro usuario modificó este registro recién. Recargá e intentá de nuevo.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> manejarIntegridadDeDatos(DataIntegrityViolationException ex) {
        return respuesta(HttpStatus.CONFLICT, "Esta acción ya fue registrada o hay un dato duplicado.");
    }

    @ExceptionHandler({
        MethodArgumentNotValidException.class,
        ConstraintViolationException.class,
        IllegalArgumentException.class
    })
    public ResponseEntity<ErrorResponse> manejarValidacion(Exception ex) {
        return respuesta(HttpStatus.BAD_REQUEST, MENSAJE_VALIDACION);
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class,
        MissingServletRequestParameterException.class
    })
    public ResponseEntity<ErrorResponse> manejarFormatoInvalido(Exception ex) {
        return respuesta(HttpStatus.BAD_REQUEST, MENSAJE_FORMATO);
    }

    @ExceptionHandler({
        NoSuchElementException.class,
        EntityNotFoundException.class
    })
    public ResponseEntity<ErrorResponse> manejarNoEncontrado(Exception ex) {
        return respuesta(HttpStatus.NOT_FOUND, "No se encontró el recurso solicitado.");
    }

    @ExceptionHandler({
        AccessDeniedException.class,
        SecurityException.class
    })
    public ResponseEntity<ErrorResponse> manejarAccesoDenegado(Exception ex) {
        return respuesta(HttpStatus.FORBIDDEN, "No tenés permisos para realizar esta acción.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> manejarErrorInesperado(Exception ex) {
        if (esAccessDeniedDeSpringSecurity(ex)) {
            return manejarAccesoDenegado(ex);
        }
        logger.error("Error interno al procesar una solicitud", ex);
        return respuesta(HttpStatus.INTERNAL_SERVER_ERROR, "Ocurrió un error interno. Intentá nuevamente en unos instantes.");
    }

    private ResponseEntity<ErrorResponse> respuesta(HttpStatusCode status, String message) {
        return ResponseEntity.status(status).body(new ErrorResponse(message));
    }

    private boolean esAccessDeniedDeSpringSecurity(Exception ex) {
        for (Class<?> tipo = ex.getClass(); tipo != null; tipo = tipo.getSuperclass()) {
            if ("org.springframework.security.access.AccessDeniedException".equals(tipo.getName())) {
                return true;
            }
        }
        return false;
    }

    private record ErrorResponse(String message) {}
}
