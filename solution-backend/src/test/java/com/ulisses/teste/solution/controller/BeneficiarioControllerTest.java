package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.ParcelaResponse;
import com.ulisses.teste.solution.service.AgendaService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BeneficiarioController.class)
class BeneficiarioControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AgendaService agendaService;

    @Test
    void consultarAgendaRetorna200ComParcelas() throws Exception {
        when(agendaService.consultarAgenda("BEN001")).thenReturn(List.of(
                new ParcelaResponse("P001", "CONV01", new BigDecimal("150.00"),
                        LocalDate.of(2026, 1, 10), "ABERTA")));

        mockMvc.perform(get("/api/beneficiarios/BEN001/agenda"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].parcelaId").value("P001"))
                .andExpect(jsonPath("$[0].status").value("ABERTA"));
    }

    @Test
    void consultarAgendaDeBeneficiarioSemParcelasRetorna200Vazio() throws Exception {
        when(agendaService.consultarAgenda("BEN999")).thenReturn(List.of());

        mockMvc.perform(get("/api/beneficiarios/BEN999/agenda"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }
}
