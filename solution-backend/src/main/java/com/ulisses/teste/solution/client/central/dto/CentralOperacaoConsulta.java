package com.ulisses.teste.solution.client.central.dto;

public sealed interface CentralOperacaoConsulta {

    record Pendente(int retryAfterSegundos) implements CentralOperacaoConsulta {
    }

    record Resolvida(String status, String motivoRejeicao) implements CentralOperacaoConsulta {
    }

    record NaoEncontrada() implements CentralOperacaoConsulta {
    }
}
