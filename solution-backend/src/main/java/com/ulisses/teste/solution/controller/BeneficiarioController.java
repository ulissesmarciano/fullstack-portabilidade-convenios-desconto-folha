package com.ulisses.teste.solution.controller;

import com.ulisses.teste.solution.dto.ParcelaResponse;
import com.ulisses.teste.solution.service.AgendaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/beneficiarios")
public class BeneficiarioController {

    private final AgendaService agendaService;

    public BeneficiarioController(AgendaService agendaService) {
        this.agendaService = agendaService;
    }

    @GetMapping("/{id}/agenda")
    public List<ParcelaResponse> agenda(@PathVariable String id) {
        return agendaService.consultarAgenda(id);
    }
}
