package com.ulisses.teste.solution.repository;

import com.ulisses.teste.solution.entity.OperacaoPortabilidade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OperacaoPortabilidadeRepository extends JpaRepository<OperacaoPortabilidade, Long> {

    Optional<OperacaoPortabilidade> findByProtocolo(String protocolo);
}
