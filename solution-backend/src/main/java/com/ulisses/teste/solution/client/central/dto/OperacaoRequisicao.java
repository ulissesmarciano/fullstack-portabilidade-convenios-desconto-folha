package com.ulisses.teste.solution.client.central.dto;

import java.util.List;

public record OperacaoRequisicao(String beneficiarioId, List<String> parcelaIds, String contaDestino) {
}
