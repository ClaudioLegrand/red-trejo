package com.redtrejo.server.websocket;

import com.redtrejo.server.event.RecursoActualizadoEvent;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class RecursoActualizadoListener {

    private final RedTrejoWebSocketHandler webSocketHandler;

    public RecursoActualizadoListener(RedTrejoWebSocketHandler webSocketHandler) {
        this.webSocketHandler = webSocketHandler;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void alConfirmarCambio(RecursoActualizadoEvent event) {
        try {
            webSocketHandler.broadcast(event.tipo());
        } catch (RuntimeException exception) {
            // Broadcasting is best-effort and must not affect a committed HTTP write.
        }
    }
}
