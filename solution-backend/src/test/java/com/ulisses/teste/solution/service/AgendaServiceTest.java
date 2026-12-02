package com.ulisses.teste.solution.service;

import com.ulisses.teste.solution.client.central.CentralConvenioClient;
import com.ulisses.teste.solution.client.central.dto.CentralParcelaResponse;
import com.ulisses.teste.solution.dto.ParcelaResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgendaServiceTest {

    @Mock
    private CentralConvenioClient centralClient;

    private AgendaService service;

    @BeforeEach
    void setUp() {
        service = new AgendaService(centralClient);
    }

    @Test
    void filtraApenasParcelasAbertas() {
        when(centralClient.buscarAgenda("BEN001")).thenReturn(List.of(
                new CentralParcelaResponse("P001", "CONV01", new BigDecimal("150.00"),
                        LocalDate.of(2026, 1, 10), "ABERTA"),
                new CentralParcelaResponse("P002", "CONV01", new BigDecimal("150.00"),
                        LocalDate.of(2026, 2, 10), "QUITADA")));

        List<ParcelaResponse> agenda = service.consultarAgenda("BEN001");

        assertThat(agenda).hasSize(1);
        assertThat(agenda.get(0).parcelaId()).isEqualTo("P001");
        assertThat(agenda.get(0).status()).isEqualTo("ABERTA");
    }

    @Test
    void agendaVaziaRetornaListaVazia() {
        when(centralClient.buscarAgenda("BEN999")).thenReturn(List.of());

        assertThat(service.consultarAgenda("BEN999")).isEmpty();
    }
}
