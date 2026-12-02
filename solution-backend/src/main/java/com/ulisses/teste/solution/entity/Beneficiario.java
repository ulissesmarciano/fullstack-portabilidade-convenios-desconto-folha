package com.ulisses.teste.solution.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import jakarta.persistence.EntityListeners;

import java.time.Instant;

@Entity
@Table(name = "beneficiario")
@EntityListeners(AuditingEntityListener.class)
public class Beneficiario {

    @Id
    @Column(name = "beneficiario_id")
    private String beneficiarioId;

    private boolean autorizado;

    @CreatedDate
    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @LastModifiedDate
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected Beneficiario() {
    }

    public Beneficiario(String beneficiarioId) {
        this.beneficiarioId = beneficiarioId;
        this.autorizado = false;
    }

    public String getBeneficiarioId() {
        return beneficiarioId;
    }

    public boolean isAutorizado() {
        return autorizado;
    }

    public void setAutorizado(boolean autorizado) {
        this.autorizado = autorizado;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}
