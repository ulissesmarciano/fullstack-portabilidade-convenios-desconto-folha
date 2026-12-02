package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.AutorizacaoRequest;
import com.ulisses.teste.solution.dto.AutorizacaoResponse;
import com.ulisses.teste.solution.service.AutorizacaoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/autorizacoes")
public class AutorizacaoController {

    private final AutorizacaoService autorizacaoService;

    public AutorizacaoController(AutorizacaoService autorizacaoService) {
        this.autorizacaoService = autorizacaoService;
    }

    @PostMapping
    public ResponseEntity<AutorizacaoResponse> registrar(@Valid @RequestBody AutorizacaoRequest request) {
        AutorizacaoResponse resposta = autorizacaoService.registrarAutorizacao(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }
}
