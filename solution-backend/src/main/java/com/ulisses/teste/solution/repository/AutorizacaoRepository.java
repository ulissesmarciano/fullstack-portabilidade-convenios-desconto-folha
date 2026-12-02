package com.ulisses.teste.solution.repository;

import com.ulisses.teste.solution.entity.Autorizacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AutorizacaoRepository extends JpaRepository<Autorizacao, Long> {
}
