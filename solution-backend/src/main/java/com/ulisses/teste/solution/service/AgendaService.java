package com.ulisses.teste.solution.service;

import com.ulisses.teste.solution.client.central.CentralConvenioClient;
import com.ulisses.teste.solution.client.central.dto.CentralParcelaResponse;
import com.ulisses.teste.solution.dto.ParcelaResponse;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AgendaService {

    private static final String STATUS_ABERTA = "ABERTA";

    private final CentralConvenioClient centralClient;

    public AgendaService(CentralConvenioClient centralClient) {
        this.centralClient = centralClient;
    }

    public List<ParcelaResponse> consultarAgenda(String beneficiarioId) {
        List<CentralParcelaResponse> agenda = centralClient.buscarAgenda(beneficiarioId);
        return agenda.stream()
                .filter(parcela -> STATUS_ABERTA.equals(parcela.status()))
                .map(parcela -> new ParcelaResponse(
                        parcela.parcelaId(),
                        parcela.convenioId(),
                        parcela.valor(),
                        parcela.dataDesconto(),
                        parcela.status()))
                .toList();
    }
}
