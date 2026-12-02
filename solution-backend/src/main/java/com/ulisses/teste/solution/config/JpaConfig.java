package com.ulisses.teste.solution.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableJpaRepositories(basePackages = "com.ulisses.teste.solution")
@EnableJpaAuditing
@EnableTransactionManagement
public class JpaConfig {
}
