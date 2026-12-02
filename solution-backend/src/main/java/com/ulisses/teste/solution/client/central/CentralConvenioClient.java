package com.ulisses.teste.solution.client.central;

import com.ulisses.teste.solution.client.central.dto.AutorizacaoRequisicao;
import com.ulisses.teste.solution.client.central.dto.CentralAutorizacaoResponse;
import com.ulisses.teste.solution.client.central.dto.CentralErroResponse;
import com.ulisses.teste.solution.client.central.dto.CentralOperacaoAceiteResponse;
import com.ulisses.teste.solution.client.central.dto.CentralOperacaoConsulta;
import com.ulisses.teste.solution.client.central.dto.CentralOperacaoStatusResponse;
import com.ulisses.teste.solution.client.central.dto.CentralParcelaResponse;
import com.ulisses.teste.solution.client.central.dto.OperacaoRequisicao;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
public class CentralConvenioClient {

    private static final Logger log = LoggerFactory.getLogger(CentralConvenioClient.class);

    private static final String MENSAGEM_INDISPONIVEL_PADRAO = "Central indisponível no momento. Tente novamente.";
    private static final String MENSAGEM_TIMEOUT =
            "Central de Convênios não respondeu a tempo. Tente novamente em instantes.";
    private static final int RETRY_AFTER_PADRAO_SEGUNDOS = 2;

    private final RestClient restClient;

    public CentralConvenioClient(RestClient centralRestClient) {
        this.restClient = centralRestClient;
    }

    public CentralAutorizacaoResponse criarAutorizacao(String beneficiarioId, String convenioId) {
        try {
            return restClient.post()
                    .uri("/autorizacoes")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new AutorizacaoRequisicao(beneficiarioId, convenioId))
                    .retrieve()
                    .body(CentralAutorizacaoResponse.class);
        } catch (ResourceAccessException ex) {
            throw indisponivelPorFalhaDeComunicacao(ex);
        }
    }

    public List<CentralParcelaResponse> buscarAgenda(String beneficiarioId) {
        try {
            return restClient.get()
                    .uri("/beneficiarios/{id}/agenda", beneficiarioId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<CentralParcelaResponse>>() {
                    });
        } catch (ResourceAccessException ex) {
            throw indisponivelPorFalhaDeComunicacao(ex);
        }
    }

    public String iniciarOperacao(String beneficiarioId, List<String> parcelaIds, String contaDestino) {
        try {
            return restClient.post()
                    .uri("/operacoes-portabilidade")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new OperacaoRequisicao(beneficiarioId, parcelaIds, contaDestino))
                    .exchange((request, response) -> {
                        if (response.getStatusCode().value() == 503) {
                            CentralErroResponse erro = response.bodyTo(CentralErroResponse.class);
                            String mensagem = erro != null && erro.erro() != null
                                    ? erro.erro()
                                    : MENSAGEM_INDISPONIVEL_PADRAO;
                            log.warn("Central indisponível ao iniciar operação para beneficiarioId={}: {}",
                                    beneficiarioId, mensagem);
                            throw new CentralIndisponivelException(mensagem);
                        }
                        CentralOperacaoAceiteResponse aceite = response.bodyTo(CentralOperacaoAceiteResponse.class);
                        return aceite.protocolo();
                    });
        } catch (ResourceAccessException ex) {
            throw indisponivelPorFalhaDeComunicacao(ex);
        }
    }

    public CentralOperacaoConsulta consultarOperacao(String protocolo) {
        try {
            return restClient.get()
                    .uri("/operacoes-portabilidade/{protocolo}", protocolo)
                    .exchange((request, response) -> {
                        int status = response.getStatusCode().value();
                        if (status == 404) {
                            return new CentralOperacaoConsulta.NaoEncontrada();
                        }
                        if (status == 204) {
                            int retryAfter = parseRetryAfter(response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
                            return new CentralOperacaoConsulta.Pendente(retryAfter);
                        }
                        CentralOperacaoStatusResponse corpo = response.bodyTo(CentralOperacaoStatusResponse.class);
                        return new CentralOperacaoConsulta.Resolvida(corpo.status(), corpo.motivoRejeicao());
                    });
        } catch (ResourceAccessException ex) {
            throw indisponivelPorFalhaDeComunicacao(ex);
        }
    }

    private CentralIndisponivelException indisponivelPorFalhaDeComunicacao(ResourceAccessException ex) {
        log.warn("Falha de comunicação com a Central de Convênios: {}", ex.getMessage());
        return new CentralIndisponivelException(MENSAGEM_TIMEOUT, ex);
    }

    private int parseRetryAfter(String valor) {
        if (valor == null) {
            return RETRY_AFTER_PADRAO_SEGUNDOS;
        }
        try {
            return Integer.parseInt(valor.trim());
        } catch (NumberFormatException ex) {
            return RETRY_AFTER_PADRAO_SEGUNDOS;
        }
    }
}
