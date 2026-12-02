package com.ulisses.teste.solution.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "parcela")
public class Parcela {

    @Id
    @Column(name = "parcela_id")
    private String parcelaId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "beneficiario_id", nullable = false)
    private Beneficiario beneficiario;

    @Column(name = "convenio_id", nullable = false)
    private String convenioId;

    @Column(nullable = false)
    private BigDecimal valor;

    @Column(name = "data_desconto", nullable = false)
    private LocalDate dataDesconto;

    // String (não enum): espelha vocabulário externo da Central, fora do nosso controle
    @Column(nullable = false)
    private String status;

    protected Parcela() {
    }

    public Parcela(String parcelaId, Beneficiario beneficiario, String convenioId, BigDecimal valor,
                   LocalDate dataDesconto, String status) {
        this.parcelaId = parcelaId;
        this.beneficiario = beneficiario;
        this.convenioId = convenioId;
        this.valor = valor;
        this.dataDesconto = dataDesconto;
        this.status = status;
    }

    public String getParcelaId() {
        return parcelaId;
    }

    public Beneficiario getBeneficiario() {
        return beneficiario;
    }

    public String getConvenioId() {
        return convenioId;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public LocalDate getDataDesconto() {
        return dataDesconto;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
