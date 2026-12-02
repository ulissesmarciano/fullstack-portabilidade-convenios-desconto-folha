package com.ulisses.teste.solution.dto;

import jakarta.validation.constraints.NotBlank;

public record AutorizacaoRequest(
        @NotBlank String beneficiarioId,
        @NotBlank String convenioId
) {
}
