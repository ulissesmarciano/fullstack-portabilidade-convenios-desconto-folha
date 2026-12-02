package com.ulisses.teste.solution.client.central.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CentralParcelaResponse(
        String parcelaId,
        String convenioId,
        BigDecimal valor,
        LocalDate dataDesconto,
        String status) {
}
