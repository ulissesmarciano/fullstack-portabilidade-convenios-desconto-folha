package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.IniciarOperacaoRequest;
import com.ulisses.teste.solution.dto.OperacaoResponse;
import com.ulisses.teste.solution.service.OperacaoPortabilidadeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/operacoes-portabilidade")
public class OperacaoPortabilidadeController {

    private final OperacaoPortabilidadeService operacaoService;

    public OperacaoPortabilidadeController(OperacaoPortabilidadeService operacaoService) {
        this.operacaoService = operacaoService;
    }

    @PostMapping
    public ResponseEntity<OperacaoResponse> iniciar(@Valid @RequestBody IniciarOperacaoRequest request) {
        OperacaoResponse resposta = operacaoService.iniciarOperacao(request);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(resposta);
    }

    @GetMapping("/{protocolo}")
    public OperacaoResponse consultar(@PathVariable String protocolo) {
        return operacaoService.consultarStatus(protocolo);
    }
}
