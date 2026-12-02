package com.ulisses.teste.solution.exception;

import com.ulisses.teste.solution.client.central.CentralIndisponivelException;
import com.ulisses.teste.solution.dto.ErroResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponse> tratarValidacao(MethodArgumentNotValidException ex) {
        String mensagem = ex.getBindingResult().getFieldErrors().stream()
                .map(erro -> erro.getField() + ": " + erro.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return responder(HttpStatus.BAD_REQUEST, mensagem, "VALIDACAO");
    }

    @ExceptionHandler(BeneficiarioNaoAutorizadoException.class)
    public ResponseEntity<ErroResponse> tratarBeneficiarioNaoAutorizado(BeneficiarioNaoAutorizadoException ex) {
        return responder(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage(), "BENEFICIARIO_NAO_AUTORIZADO");
    }

    @ExceptionHandler(ParcelaInvalidaException.class)
    public ResponseEntity<ErroResponse> tratarParcelaInvalida(ParcelaInvalidaException ex) {
        return responder(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage(), "PARCELA_INVALIDA");
    }

    @ExceptionHandler(OperacaoNaoEncontradaException.class)
    public ResponseEntity<ErroResponse> tratarOperacaoNaoEncontrada(OperacaoNaoEncontradaException ex) {
        return responder(HttpStatus.NOT_FOUND, ex.getMessage(), "OPERACAO_NAO_ENCONTRADA");
    }

    @ExceptionHandler(CentralIndisponivelException.class)
    public ResponseEntity<ErroResponse> tratarCentralIndisponivel(CentralIndisponivelException ex) {
        return responder(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), "CENTRAL_INDISPONIVEL");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResponse> tratarErroInesperado(Exception ex) {
        log.error("Erro inesperado", ex);
        return responder(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno inesperado", "ERRO_INTERNO");
    }

    private ResponseEntity<ErroResponse> responder(HttpStatus status, String mensagem, String codigo) {
        return ResponseEntity.status(status).body(new ErroResponse(mensagem, codigo));
    }
}
