package com.ulisses.teste.solution.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record IniciarOperacaoRequest(
        @NotBlank String beneficiarioId,
        @NotEmpty List<String> parcelaIds,
        @NotBlank String contaDestino) {
}
