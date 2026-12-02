package com.ulisses.teste.solution.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "operacao_portabilidade")
@EntityListeners(AuditingEntityListener.class)
public class OperacaoPortabilidade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String protocolo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "beneficiario_id", nullable = false)
    private Beneficiario beneficiario;

    @ManyToMany
    @JoinTable(
            name = "operacao_parcela",
            joinColumns = @JoinColumn(name = "operacao_id"),
            inverseJoinColumns = @JoinColumn(name = "parcela_id")
    )
    private List<Parcela> parcelas = new ArrayList<>();

    @Column(name = "conta_destino", nullable = false)
    private String contaDestino;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusOperacao status;

    @Column(name = "motivo_rejeicao")
    private String motivoRejeicao;

    @CreatedDate
    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @LastModifiedDate
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected OperacaoPortabilidade() {
    }

    public OperacaoPortabilidade(String protocolo, Beneficiario beneficiario, List<Parcela> parcelas,
                                  String contaDestino, StatusOperacao status) {
        this.protocolo = protocolo;
        this.beneficiario = beneficiario;
        this.parcelas = new ArrayList<>(parcelas);
        this.contaDestino = contaDestino;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public String getProtocolo() {
        return protocolo;
    }

    public void setProtocolo(String protocolo) {
        this.protocolo = protocolo;
    }

    public Beneficiario getBeneficiario() {
        return beneficiario;
    }

    public List<Parcela> getParcelas() {
        return parcelas;
    }

    public String getContaDestino() {
        return contaDestino;
    }

    public StatusOperacao getStatus() {
        return status;
    }

    public void setStatus(StatusOperacao status) {
        this.status = status;
    }

    public String getMotivoRejeicao() {
        return motivoRejeicao;
    }

    public void setMotivoRejeicao(String motivoRejeicao) {
        this.motivoRejeicao = motivoRejeicao;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}
