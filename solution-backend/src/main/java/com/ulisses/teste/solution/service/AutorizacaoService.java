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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AutorizacaoService {

    private final CentralConvenioClient centralClient;
    private final BeneficiarioRepository beneficiarioRepository;
    private final AutorizacaoRepository autorizacaoRepository;

    public AutorizacaoService(CentralConvenioClient centralClient,
                               BeneficiarioRepository beneficiarioRepository,
                               AutorizacaoRepository autorizacaoRepository) {
        this.centralClient = centralClient;
        this.beneficiarioRepository = beneficiarioRepository;
        this.autorizacaoRepository = autorizacaoRepository;
    }

    @Transactional
    public AutorizacaoResponse registrarAutorizacao(AutorizacaoRequest request) {
            CentralAutorizacaoResponse resposta = centralClient.criarAutorizacao(request.beneficiarioId(), request.convenioId());

        Beneficiario beneficiario = beneficiarioRepository.findById(request.beneficiarioId())
                .orElseGet(() -> new Beneficiario(request.beneficiarioId()));
                beneficiario.setAutorizado(true);
        beneficiarioRepository.save(beneficiario);

        Instant dataHora = Instant.now();
        Autorizacao autorizacao = new Autorizacao(beneficiario, resposta.autorizacaoId(), dataHora, StatusAutorizacao.ATIVA);
        autorizacaoRepository.save(autorizacao);

        return new AutorizacaoResponse(beneficiario.getBeneficiarioId(), resposta.autorizacaoId(),
                beneficiario.isAutorizado(), dataHora);
    }
}
