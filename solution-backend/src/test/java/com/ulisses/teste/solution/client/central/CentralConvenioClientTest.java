package com.ulisses.teste.solution.client.central;

import com.ulisses.teste.solution.client.central.dto.CentralAutorizacaoResponse;
import com.ulisses.teste.solution.client.central.dto.CentralOperacaoConsulta;
import com.ulisses.teste.solution.client.central.dto.CentralParcelaResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.SocketTimeoutException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CentralConvenioClientTest {

    private static final String BASE_URL = "http://central-fake";

    private MockRestServiceServer server;
    private CentralConvenioClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl(BASE_URL);
        server = MockRestServiceServer.bindTo(builder).build();
        client = new CentralConvenioClient(builder.build());
    }

    @Test
    void criarAutorizacaoRetornaAutorizacaoId() {
        server.expect(requestTo(BASE_URL + "/autorizacoes"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"autorizacaoId\":\"abc-123\"}", MediaType.APPLICATION_JSON));

        CentralAutorizacaoResponse resposta = client.criarAutorizacao("BEN001", "CONV01");

        assertThat(resposta.autorizacaoId()).isEqualTo("abc-123");
        server.verify();
    }

    @Test
    void buscarAgendaMapeiaLista() {
        server.expect(requestTo(BASE_URL + "/beneficiarios/BEN001/agenda"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        "[{\"parcelaId\":\"P001\",\"convenioId\":\"CONV01\",\"valor\":150.00,"
                                + "\"dataDesconto\":\"2026-01-10\",\"status\":\"ABERTA\"}]",
                        MediaType.APPLICATION_JSON));

        List<CentralParcelaResponse> parcelas = client.buscarAgenda("BEN001");

        assertThat(parcelas).hasSize(1);
        assertThat(parcelas.get(0).parcelaId()).isEqualTo("P001");
        assertThat(parcelas.get(0).status()).isEqualTo("ABERTA");
        server.verify();
    }

    @Test
    void buscarAgendaDeBeneficiarioDesconhecidoRetornaVazia() {
        server.expect(requestTo(BASE_URL + "/beneficiarios/BEN999/agenda"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

        assertThat(client.buscarAgenda("BEN999")).isEmpty();
        server.verify();
    }

    @Test
    void iniciarOperacaoRetornaProtocolo() {
        server.expect(requestTo(BASE_URL + "/operacoes-portabilidade"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatus.ACCEPTED)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"protocolo\":\"proto-123\"}"));

        String protocolo = client.iniciarOperacao("BEN001", List.of("P001"), "CONTA-1");

        assertThat(protocolo).isEqualTo("proto-123");
        server.verify();
    }

    @Test
    void iniciarOperacaoComBenErroLancaExcecaoComMensagemDaCentral() {
        server.expect(requestTo(BASE_URL + "/operacoes-portabilidade"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"erro\":\"Central indisponível no momento (simulado). Tente novamente.\"}"));

        assertThatThrownBy(() -> client.iniciarOperacao("BEN_ERRO", List.of("P001"), "CONTA-1"))
                .isInstanceOf(CentralIndisponivelException.class)
                .hasMessage("Central indisponível no momento (simulado). Tente novamente.");
        server.verify();
    }

    @Test
    void consultarOperacaoPendenteLeHeaderRetryAfter() {
        server.expect(requestTo(BASE_URL + "/operacoes-portabilidade/proto-123"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withStatus(HttpStatus.NO_CONTENT).header("Retry-After", "2"));

        CentralOperacaoConsulta consulta = client.consultarOperacao("proto-123");

        assertInstanceOf(CentralOperacaoConsulta.Pendente.class, consulta);
        assertThat(((CentralOperacaoConsulta.Pendente) consulta).retryAfterSegundos()).isEqualTo(2);
        server.verify();
    }

    @Test
    void consultarOperacaoResolvidaRetornaStatusEMotivo() {
        server.expect(requestTo(BASE_URL + "/operacoes-portabilidade/proto-123"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        "{\"status\":\"REJEITADA\",\"motivoRejeicao\":\"Limite de margem consignável\"}",
                        MediaType.APPLICATION_JSON));

        CentralOperacaoConsulta consulta = client.consultarOperacao("proto-123");

        assertInstanceOf(CentralOperacaoConsulta.Resolvida.class, consulta);
        CentralOperacaoConsulta.Resolvida resolvida = (CentralOperacaoConsulta.Resolvida) consulta;
        assertThat(resolvida.status()).isEqualTo("REJEITADA");
        assertThat(resolvida.motivoRejeicao()).isEqualTo("Limite de margem consignável");
        server.verify();
    }

    @Test
    void consultarOperacaoInexistenteRetornaNaoEncontrada() {
        server.expect(requestTo(BASE_URL + "/operacoes-portabilidade/protocolo-invalido"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withStatus(HttpStatus.NOT_FOUND)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"erro\":\"Protocolo não encontrado\"}"));

        CentralOperacaoConsulta consulta = client.consultarOperacao("protocolo-invalido");

        assertInstanceOf(CentralOperacaoConsulta.NaoEncontrada.class, consulta);
        server.verify();
    }

    @Test
    void falhaDeConexaoLancaCentralIndisponivelException() {
        server.expect(requestTo(BASE_URL + "/beneficiarios/BEN001/agenda"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(request -> {
                    throw new SocketTimeoutException("timeout simulado");
                });

        assertThatThrownBy(() -> client.buscarAgenda("BEN001"))
                .isInstanceOf(CentralIndisponivelException.class);
        server.verify();
    }
}
