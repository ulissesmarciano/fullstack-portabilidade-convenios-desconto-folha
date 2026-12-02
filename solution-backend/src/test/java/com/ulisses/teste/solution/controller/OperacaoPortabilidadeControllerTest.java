package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.OperacaoResponse;
import com.ulisses.teste.solution.entity.StatusOperacao;
import com.ulisses.teste.solution.exception.BeneficiarioNaoAutorizadoException;
import com.ulisses.teste.solution.service.OperacaoPortabilidadeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OperacaoPortabilidadeController.class)
class OperacaoPortabilidadeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OperacaoPortabilidadeService operacaoService;

    @Test
    void iniciarOperacaoRetorna202() throws Exception {
        when(operacaoService.iniciarOperacao(any())).thenReturn(new OperacaoResponse(
                "proto-1", "BEN001", StatusOperacao.PENDENTE, null, List.of("P001"), "CONTA-1",
                Instant.parse("2026-01-01T10:00:00Z"), Instant.parse("2026-01-01T10:00:00Z"), null));

        mockMvc.perform(post("/api/operacoes-portabilidade")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"beneficiarioId":"BEN001","parcelaIds":["P001"],"contaDestino":"CONTA-1"}
                                """))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.protocolo").value("proto-1"))
                .andExpect(jsonPath("$.status").value("PENDENTE"));
    }

    @Test
    void iniciarOperacaoComCorpoInvalidoRetorna400() throws Exception {
        mockMvc.perform(post("/api/operacoes-portabilidade")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"beneficiarioId":"","parcelaIds":[],"contaDestino":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDACAO"));
    }

    @Test
    void iniciarOperacaoComBeneficiarioNaoAutorizadoRetorna422() throws Exception {
        when(operacaoService.iniciarOperacao(any()))
                .thenThrow(new BeneficiarioNaoAutorizadoException("Beneficiário não autorizado"));

        mockMvc.perform(post("/api/operacoes-portabilidade")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"beneficiarioId":"BEN999","parcelaIds":["P001"],"contaDestino":"CONTA-1"}
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_NAO_AUTORIZADO"));
    }

    @Test
    void consultarOperacaoRetorna200() throws Exception {
        when(operacaoService.consultarStatus("proto-1")).thenReturn(new OperacaoResponse(
                "proto-1", "BEN001", StatusOperacao.CONFIRMADA, null, List.of("P001"), "CONTA-1",
                Instant.parse("2026-01-01T10:00:00Z"), Instant.parse("2026-01-01T10:00:05Z"), null));

        mockMvc.perform(get("/api/operacoes-portabilidade/proto-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMADA"));
    }
}
