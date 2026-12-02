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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OperacaoPortabilidadeService {

    private static final Logger log = LoggerFactory.getLogger(OperacaoPortabilidadeService.class);
    private static final String STATUS_ABERTA = "ABERTA";

    private final CentralConvenioClient centralClient;
    private final BeneficiarioRepository beneficiarioRepository;
    private final ParcelaRepository parcelaRepository;
    private final OperacaoPortabilidadeRepository operacaoRepository;

    public OperacaoPortabilidadeService(CentralConvenioClient centralClient,
                                         BeneficiarioRepository beneficiarioRepository,
                                         ParcelaRepository parcelaRepository,
                                         OperacaoPortabilidadeRepository operacaoRepository) {
        this.centralClient = centralClient;
        this.beneficiarioRepository = beneficiarioRepository;
        this.parcelaRepository = parcelaRepository;
        this.operacaoRepository = operacaoRepository;
    }

    @Transactional
    public OperacaoResponse iniciarOperacao(IniciarOperacaoRequest request) {
        Beneficiario beneficiario = beneficiarioRepository.findById(request.beneficiarioId())
                .filter(Beneficiario::isAutorizado)
                .orElseThrow(() -> new BeneficiarioNaoAutorizadoException(
                        "Beneficiário " + request.beneficiarioId() + " não autorizado para portabilidade"));

        Map<String, CentralParcelaResponse> agendaPorId = centralClient.buscarAgenda(request.beneficiarioId())
                .stream()
                .collect(Collectors.toMap(CentralParcelaResponse::parcelaId, Function.identity()));

        List<Parcela> parcelasSelecionadas = new ArrayList<>();
        for (String parcelaId : request.parcelaIds()) {
            CentralParcelaResponse parcelaCentral = agendaPorId.get(parcelaId);
            if (parcelaCentral == null || !STATUS_ABERTA.equals(parcelaCentral.status())) {
                throw new ParcelaInvalidaException(
                        "Parcela " + parcelaId + " não está disponível para portabilidade");
            }
            Parcela parcela = parcelaRepository.findById(parcelaId)
                    .orElseGet(() -> new Parcela(parcelaId, beneficiario, parcelaCentral.convenioId(),
                            parcelaCentral.valor(), parcelaCentral.dataDesconto(), parcelaCentral.status()));
            parcela.setStatus(parcelaCentral.status());
            parcelasSelecionadas.add(parcela);
        }
        parcelaRepository.saveAll(parcelasSelecionadas);

        String protocolo = centralClient.iniciarOperacao(request.beneficiarioId(), request.parcelaIds(),
                request.contaDestino());

        OperacaoPortabilidade operacao = new OperacaoPortabilidade(protocolo, beneficiario, parcelasSelecionadas,
                request.contaDestino(), StatusOperacao.PENDENTE);
        operacaoRepository.saveAndFlush(operacao);

        return mapearResposta(operacao, null);
    }

    @Transactional
    public OperacaoResponse consultarStatus(String protocolo) {
        OperacaoPortabilidade operacao = operacaoRepository.findByProtocolo(protocolo)
                .orElseThrow(() -> new OperacaoNaoEncontradaException(
                        "Operação com protocolo " + protocolo + " não encontrada"));

        if (operacao.getStatus() != StatusOperacao.PENDENTE) {
            return mapearResposta(operacao, null);
        }
        return consultarNaCentral(operacao);
    }

    private OperacaoResponse consultarNaCentral(OperacaoPortabilidade operacao) {
        CentralOperacaoConsulta consulta;
        try {
            consulta = centralClient.consultarOperacao(operacao.getProtocolo());
        } catch (CentralIndisponivelException ex) {
            log.warn("Central indisponível ao consultar operação {}: {}", operacao.getProtocolo(), ex.getMessage());
            return mapearResposta(operacao, null);
        }

        return switch (consulta) {
            case CentralOperacaoConsulta.Pendente pendente -> mapearResposta(operacao, pendente.retryAfterSegundos());
            case CentralOperacaoConsulta.Resolvida resolvida -> {
                operacao.setStatus(StatusOperacao.valueOf(resolvida.status()));
                operacao.setMotivoRejeicao(resolvida.motivoRejeicao());
                operacaoRepository.saveAndFlush(operacao);
                yield mapearResposta(operacao, null);
            }
            case CentralOperacaoConsulta.NaoEncontrada ignored -> {
                operacao.setStatus(StatusOperacao.ERRO);
                operacao.setMotivoRejeicao("Protocolo não encontrado na Central");
                operacaoRepository.saveAndFlush(operacao);
                yield mapearResposta(operacao, null);
            }
        };
    }

    private OperacaoResponse mapearResposta(OperacaoPortabilidade operacao, Integer retryAfterSegundos) {
        List<String> parcelaIds = operacao.getParcelas().stream().map(Parcela::getParcelaId).toList();
        return new OperacaoResponse(
                operacao.getProtocolo(),
                operacao.getBeneficiario().getBeneficiarioId(),
                operacao.getStatus(),
                operacao.getMotivoRejeicao(),
                parcelaIds,
                operacao.getContaDestino(),
                operacao.getCriadoEm(),
                operacao.getAtualizadoEm(),
                retryAfterSegundos);
    }
}
