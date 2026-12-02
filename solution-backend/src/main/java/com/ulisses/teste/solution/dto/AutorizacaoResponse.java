package com.ulisses.teste.solution.dto;

import java.time.Instant;

public record AutorizacaoResponse(
        String beneficiarioId,
        String autorizacaoId,
        boolean autorizado,
        Instant dataHora) {
}
