package com.redtrejo.server.websocket;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@Component
public class RedTrejoWebSocketHandler extends TextWebSocketHandler {

    private static final Set<String> TIPOS_EVENTO = Set.of("PUEBLO", "BANNERS", "CATEGORIAS", "PROFESIONALES", "CLASIFICADOS", "PLANES");
    private static final Pattern PING = Pattern.compile("\"tipo\"\\s*:\\s*\"PING\"");
    private final Set<WebSocketSession> sesiones = ConcurrentHashMap.newKeySet();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sesiones.add(session);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        if (PING.matcher(message.getPayload()).find()) {
            enviar(session, "{\"tipo\":\"PONG\"}");
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sesiones.remove(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        cerrarSesion(session, CloseStatus.SERVER_ERROR);
    }

    public void broadcast(String tipo) {
        if (!TIPOS_EVENTO.contains(tipo)) return;
        String mensaje = "{\"tipo\":\"" + tipo + "\",\"ts\":" + Instant.now().toEpochMilli() + "}";

        for (WebSocketSession session : sesiones) {
            enviar(session, mensaje);
        }
    }

    private void enviar(WebSocketSession session, String mensaje) {
        try {
            synchronized (session) {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(mensaje));
                } else {
                    sesiones.remove(session);
                }
            }
        } catch (IOException | RuntimeException exception) {
            cerrarSesion(session, CloseStatus.SERVER_ERROR);
        }
    }

    private void cerrarSesion(WebSocketSession session, CloseStatus status) {
        sesiones.remove(session);
        try {
            if (session.isOpen()) {
                session.close(status);
            }
        } catch (IOException | RuntimeException ignored) {
            // A dead session must not affect HTTP operations or other broadcasts.
        }
    }
}
