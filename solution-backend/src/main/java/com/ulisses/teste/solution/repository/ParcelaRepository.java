package com.ulisses.teste.solution.repository;

import com.ulisses.teste.solution.entity.Parcela;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ParcelaRepository extends JpaRepository<Parcela, String> {
}
