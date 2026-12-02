package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.AutorizacaoResponse;
import com.ulisses.teste.solution.service.AutorizacaoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AutorizacaoController.class)
class AutorizacaoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AutorizacaoService autorizacaoService;

    @Test
    void registrarAutorizacaoRetorna201() throws Exception {
        when(autorizacaoService.registrarAutorizacao(any())).thenReturn(new AutorizacaoResponse(
                "BEN001", "auth-abc", true, Instant.parse("2026-01-01T10:00:00Z")));

        mockMvc.perform(post("/api/autorizacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"beneficiarioId":"BEN001","convenioId":"CONV01","nome":"Fulano"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.beneficiarioId").value("BEN001"))
                .andExpect(jsonPath("$.autorizacaoId").value("auth-abc"))
                .andExpect(jsonPath("$.autorizado").value(true));
    }

    @Test
    void requisicaoComBeneficiarioIdEmBrancoRetorna400() throws Exception {
        mockMvc.perform(post("/api/autorizacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"beneficiarioId":"","convenioId":"CONV01"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDACAO"));
    }
}
