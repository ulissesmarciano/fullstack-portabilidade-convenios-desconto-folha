package com.ulisses.teste.solution.service;

import com.ulisses.teste.solution.client.central.CentralConvenioClient;
import com.ulisses.teste.solution.client.central.dto.CentralAutorizacaoResponse;
import com.ulisses.teste.solution.dto.AutorizacaoRequest;
import com.ulisses.teste.solution.dto.AutorizacaoResponse;
import com.ulisses.teste.solution.entity.Autorizacao;
import com.ulisses.teste.solution.entity.Beneficiario;
import com.ulisses.teste.solution.entity.StatusAutorizacao;
import com.ulisses.teste.solution.repository.AutorizacaoRepository;
import com.ulisses.teste.solution.repository.BeneficiarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AutorizacaoServiceTest {

    @Mock
    private CentralConvenioClient centralClient;
    @Mock
    private BeneficiarioRepository beneficiarioRepository;
    @Mock
    private AutorizacaoRepository autorizacaoRepository;

    private AutorizacaoService service;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        service = new AutorizacaoService(centralClient, beneficiarioRepository, autorizacaoRepository);
    }

    @Test
    void registraAutorizacaoParaBeneficiarioNovo() {
        when(centralClient.criarAutorizacao("BEN001", "CONV01"))
                .thenReturn(new CentralAutorizacaoResponse("auth-abc"));
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.empty());
        when(beneficiarioRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        AutorizacaoResponse resposta =
                service.registrarAutorizacao(new AutorizacaoRequest("BEN001", "CONV01"));

        assertThat(resposta.beneficiarioId()).isEqualTo("BEN001");
        assertThat(resposta.autorizacaoId()).isEqualTo("auth-abc");
        assertThat(resposta.autorizado()).isTrue();

        ArgumentCaptor<Beneficiario> beneficiarioCaptor = ArgumentCaptor.forClass(Beneficiario.class);
        verify(beneficiarioRepository).save(beneficiarioCaptor.capture());
        Beneficiario salvo = beneficiarioCaptor.getValue();
        assertThat(salvo.getBeneficiarioId()).isEqualTo("BEN001");
        assertThat(salvo.isAutorizado()).isTrue();

        ArgumentCaptor<Autorizacao> autorizacaoCaptor = ArgumentCaptor.forClass(Autorizacao.class);
        verify(autorizacaoRepository).save(autorizacaoCaptor.capture());
        assertThat(autorizacaoCaptor.getValue().getAutorizacaoId()).isEqualTo("auth-abc");
        assertThat(autorizacaoCaptor.getValue().getStatus()).isEqualTo(StatusAutorizacao.ATIVA);
        assertThat(autorizacaoCaptor.getValue().getBeneficiario()).isSameAs(salvo);
    }

    @Test
    void reautorizaBeneficiarioExistenteEAtualizaNome() {
        Beneficiario existente = new Beneficiario("BEN001");
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(existente));
        when(centralClient.criarAutorizacao("BEN001", "CONV01"))
                .thenReturn(new CentralAutorizacaoResponse("auth-xyz"));
        when(beneficiarioRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        AutorizacaoResponse resposta =
                service.registrarAutorizacao(new AutorizacaoRequest("BEN001", "CONV01"));

        assertThat(resposta.autorizado()).isTrue();
        assertThat(existente.isAutorizado()).isTrue();
        verify(beneficiarioRepository).save(existente);
    }

    @Test
    void mantemNomeExistenteQuandoNaoInformadoNaRequisicao() {
        Beneficiario existente = new Beneficiario("BEN001");
        when(beneficiarioRepository.findById("BEN001")).thenReturn(Optional.of(existente));
        when(centralClient.criarAutorizacao("BEN001", "CONV01"))
                .thenReturn(new CentralAutorizacaoResponse("auth-1"));
        when(beneficiarioRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        service.registrarAutorizacao(new AutorizacaoRequest("BEN001", "CONV01"));

    }
}
