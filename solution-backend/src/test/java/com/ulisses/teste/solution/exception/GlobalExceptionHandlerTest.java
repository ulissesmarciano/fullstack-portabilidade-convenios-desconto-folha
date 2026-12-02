package com.ulisses.teste.solution.exception;

import com.ulisses.teste.solution.client.central.CentralIndisponivelException;
import com.ulisses.teste.solution.dto.ErroResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapeiaBeneficiarioNaoAutorizadoPara422() {
        ResponseEntity<ErroResponse> resp = handler.tratarBeneficiarioNaoAutorizado(
                new BeneficiarioNaoAutorizadoException("Beneficiário não autorizado"));

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(resp.getBody().codigo()).isEqualTo("BENEFICIARIO_NAO_AUTORIZADO");
        assertThat(resp.getBody().erro()).isEqualTo("Beneficiário não autorizado");
    }

    @Test
    void mapeiaParcelaInvalidaPara422() {
        ResponseEntity<ErroResponse> resp =
                handler.tratarParcelaInvalida(new ParcelaInvalidaException("Parcela inválida"));

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(resp.getBody().codigo()).isEqualTo("PARCELA_INVALIDA");
    }

    @Test
    void mapeiaOperacaoNaoEncontradaPara404() {
        ResponseEntity<ErroResponse> resp = handler.tratarOperacaoNaoEncontrada(
                new OperacaoNaoEncontradaException("Operação não encontrada"));

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(resp.getBody().codigo()).isEqualTo("OPERACAO_NAO_ENCONTRADA");
    }

    @Test
    void mapeiaCentralIndisponivelPara503() {
        ResponseEntity<ErroResponse> resp = handler.tratarCentralIndisponivel(
                new CentralIndisponivelException("Central fora do ar"));

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(resp.getBody().codigo()).isEqualTo("CENTRAL_INDISPONIVEL");
    }

    @Test
    void mapeiaErroInesperadoPara500ComMensagemGenericaSemVazarDetalhe() {
        ResponseEntity<ErroResponse> resp =
                handler.tratarErroInesperado(new RuntimeException("detalhe interno sensível"));

        assertThat(resp.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(resp.getBody().codigo()).isEqualTo("ERRO_INTERNO");
        assertThat(resp.getBody().erro()).isEqualTo("Erro interno inesperado");
    }
}
