package com.ulisses.teste.solution.dto;

import com.ulisses.teste.solution.entity.StatusOperacao;

import java.time.Instant;
import java.util.List;

public record OperacaoResponse(
        String protocolo,
        String beneficiarioId,
        StatusOperacao status,
        String motivoRejeicao,
        List<String> parcelaIds,
        String contaDestino,
        Instant criadoEm,
        Instant atualizadoEm,
        Integer retryAfterSegundos) {
}
