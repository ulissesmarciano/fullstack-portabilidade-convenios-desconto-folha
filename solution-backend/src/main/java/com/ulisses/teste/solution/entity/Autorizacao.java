package com.ulisses.teste.solution.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "autorizacao")
public class Autorizacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "beneficiario_id", nullable = false)
    private Beneficiario beneficiario;

    @Column(name = "autorizacao_id", nullable = false)
    private String autorizacaoId;

    @Column(name = "data_hora", nullable = false)
    private Instant dataHora;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusAutorizacao status;

    protected Autorizacao() {
    }

    public Autorizacao(Beneficiario beneficiario, String autorizacaoId, Instant dataHora, StatusAutorizacao status) {
        this.beneficiario = beneficiario;
        this.autorizacaoId = autorizacaoId;
        this.dataHora = dataHora;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public Beneficiario getBeneficiario() {
        return beneficiario;
    }

    public String getAutorizacaoId() {
        return autorizacaoId;
    }

    public Instant getDataHora() {
        return dataHora;
    }

    public StatusAutorizacao getStatus() {
        return status;
    }

    public void setStatus(StatusAutorizacao status) {
        this.status = status;
    }
}
