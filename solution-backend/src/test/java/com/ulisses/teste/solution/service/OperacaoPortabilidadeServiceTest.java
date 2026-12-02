package com.ulisses.teste.solution.service;

import com.ulisses.teste.solution.client.central.CentralConvenioClient;
import com.ulisses.teste.solution.client.central.CentralIndisponivelException;
import com.ulisses.teste.solution.client.central.dto.CentralOperacaoConsulta;
import com.ulisses.teste.solution.client.central.dto.CentralParcelaResponse;
import com.ulisses.teste.solution.dto.IniciarOperacaoRequest;
import com.ulisses.teste.solution.dto.OperacaoResponse;
import com.ulisses.teste.solution.entity.Beneficiario;
import com.ulisses.teste.solution.entity.OperacaoPortabilidade;
import com.ulisses.teste.solution.entity.Parcela;
import com.ulisses.teste.solution.entity.StatusOperacao;
import com.ulisses.teste.solution.exception.BeneficiarioNaoAutorizadoException;
import com.ulisses.teste.solution.exception.OperacaoNaoEncontradaException;
import com.ulisses.teste.solution.exception.ParcelaInvalidaException;
import com.ulisses.teste.solution.repository.BeneficiarioRepository;
import com.ulisses.teste.solution.repository.OperacaoPortabilidadeRepository;
import com.ulisses.teste.solution.repository.ParcelaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OperacaoPortabilidadeServiceTest {

    @Mock
    private CentralConvenioClient centralClient;
    @Mock
    private BeneficiarioRepository beneficiarioRepository;
    @Mock
    private ParcelaRepository parcelaRepository;
    @Mock
    private OperacaoPortabilidadeRepository operacaoRepository;

    private OperacaoPortabilidadeService service;

    @BeforeEach
    void setUp() {
        service = new OperacaoPortabilidadeService(centralClient, beneficiarioRepository, parcelaRepository,
                operacaoRepository);
    }

    // ---- iniciarOperacao ----

    @Test
    void iniciaOperacaoComSucesso() {
        Beneficiario beneficiario = autorizado("BEN001");
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(beneficiario));
        when(centralClient.buscarAgenda("BEN001")).thenReturn(List.of(
                new CentralParcelaResponse("P001", "CONV01", new BigDecimal("150.00"),
                        LocalDate.of(2026, 1, 10), "ABERTA")));
        when(parcelaRepository.findById("P001")).thenReturn(Optional.empty());
        when(centralClient.iniciarOperacao("BEN001", List.of("P001"), "CONTA-1")).thenReturn("proto-1");
        when(operacaoRepository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OperacaoResponse resposta =
                service.iniciarOperacao(new IniciarOperacaoRequest("BEN001", List.of("P001"), "CONTA-1"));

        assertThat(resposta.protocolo()).isEqualTo("proto-1");
        assertThat(resposta.status()).isEqualTo(StatusOperacao.PENDENTE);
        assertThat(resposta.parcelaIds()).containsExactly("P001");
        assertThat(resposta.contaDestino()).isEqualTo("CONTA-1");
        verify(parcelaRepository).saveAll(anyList());
        verify(centralClient).iniciarOperacao("BEN001", List.of("P001"), "CONTA-1");
    }

    @Test
    void lancaExcecaoQuandoBeneficiarioNaoEncontrado() {
        when(beneficiarioRepository.findById("BEN_DESCONHECIDO")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.iniciarOperacao(
                new IniciarOperacaoRequest("BEN_DESCONHECIDO", List.of("P001"), "CONTA-1")))
                .isInstanceOf(BeneficiarioNaoAutorizadoException.class);

        verifyNoInteractions(centralClient);
    }

    @Test
    void lancaExcecaoQuandoBeneficiarioNaoAutorizado() {
        Beneficiario naoAutorizado = new Beneficiario("BEN001");
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(naoAutorizado));

        assertThatThrownBy(() -> service.iniciarOperacao(
                new IniciarOperacaoRequest("BEN001", List.of("P001"), "CONTA-1")))
                .isInstanceOf(BeneficiarioNaoAutorizadoException.class);

        verifyNoInteractions(centralClient);
    }

    @Test
    void lancaExcecaoQuandoParcelaNaoEstaNaAgenda() {
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(autorizado("BEN001")));
        when(centralClient.buscarAgenda("BEN001")).thenReturn(List.of());

        assertThatThrownBy(() -> service.iniciarOperacao(
                new IniciarOperacaoRequest("BEN001", List.of("P999"), "CONTA-1")))
                .isInstanceOf(ParcelaInvalidaException.class);

        verify(centralClient, never()).iniciarOperacao(any(), any(), any());
    }

    @Test
    void lancaExcecaoQuandoParcelaNaoEstaAberta() {
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(autorizado("BEN001")));
        when(centralClient.buscarAgenda("BEN001")).thenReturn(List.of(
                new CentralParcelaResponse("P001", "CONV01", new BigDecimal("150.00"),
                        LocalDate.of(2026, 1, 10), "QUITADA")));

        assertThatThrownBy(() -> service.iniciarOperacao(
                new IniciarOperacaoRequest("BEN001", List.of("P001"), "CONTA-1")))
                .isInstanceOf(ParcelaInvalidaException.class);

        verify(centralClient, never()).iniciarOperacao(any(), any(), any());
    }

    // ---- consultarStatus ----

    @Test
    void lancaExcecaoQuandoOperacaoNaoEncontrada() {
        when(operacaoRepository.findByProtocolo("proto-x")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.consultarStatus("proto-x"))
                .isInstanceOf(OperacaoNaoEncontradaException.class);
    }

    @Test
    void retornaDiretoDoBancoQuandoStatusJaTerminal() {
        OperacaoPortabilidade operacao = operacaoPendente();
        operacao.setStatus(StatusOperacao.CONFIRMADA);
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacao));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.CONFIRMADA);
        verifyNoInteractions(centralClient);
    }

    @Test
    void retornaPendenteComRetryAfterQuandoCentralAindaNaoResolveu() {
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacaoPendente()));
        when(centralClient.consultarOperacao("proto-1")).thenReturn(new CentralOperacaoConsulta.Pendente(3));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.PENDENTE);
        assertThat(resposta.retryAfterSegundos()).isEqualTo(3);
        verify(operacaoRepository, never()).saveAndFlush(any());
    }

    @Test
    void atualizaParaConfirmadaQuandoCentralResolve() {
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacaoPendente()));
        when(centralClient.consultarOperacao("proto-1"))
                .thenReturn(new CentralOperacaoConsulta.Resolvida("CONFIRMADA", null));
        when(operacaoRepository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.CONFIRMADA);
        assertThat(resposta.motivoRejeicao()).isNull();
    }

    @Test
    void atualizaParaRejeitadaComMotivoQuandoCentralResolve() {
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacaoPendente()));
        when(centralClient.consultarOperacao("proto-1"))
                .thenReturn(new CentralOperacaoConsulta.Resolvida("REJEITADA", "Limite de margem consignável"));
        when(operacaoRepository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.REJEITADA);
        assertThat(resposta.motivoRejeicao()).isEqualTo("Limite de margem consignável");
    }

    @Test
    void atualizaParaErroQuandoProtocoloSumiuDaCentral() {
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacaoPendente()));
        when(centralClient.consultarOperacao("proto-1")).thenReturn(new CentralOperacaoConsulta.NaoEncontrada());
        when(operacaoRepository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.ERRO);
        assertThat(resposta.motivoRejeicao()).isNotBlank();
    }

    @Test
    void mantemPendenteQuandoCentralIndisponivelDuranteConsulta() {
        when(operacaoRepository.findByProtocolo("proto-1")).thenReturn(Optional.of(operacaoPendente()));
        when(centralClient.consultarOperacao("proto-1"))
                .thenThrow(new CentralIndisponivelException("Central fora do ar"));

        OperacaoResponse resposta = service.consultarStatus("proto-1");

        assertThat(resposta.status()).isEqualTo(StatusOperacao.PENDENTE);
        verify(operacaoRepository, never()).saveAndFlush(any());
    }

    private Beneficiario autorizado(String id) {
        Beneficiario beneficiario = new Beneficiario(id);
        beneficiario.setAutorizado(true);
        return beneficiario;
    }

    private OperacaoPortabilidade operacaoPendente() {
        Beneficiario beneficiario = autorizado("BEN001");
        Parcela parcela = new Parcela("P001", beneficiario, "CONV01", new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), "ABERTA");
        return new OperacaoPortabilidade("proto-1", beneficiario, List.of(parcela), "CONTA-1",
                StatusOperacao.PENDENTE);
    }
}
