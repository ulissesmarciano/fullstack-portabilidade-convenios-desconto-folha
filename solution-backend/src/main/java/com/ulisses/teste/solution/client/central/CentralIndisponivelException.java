package com.ulisses.teste.solution.client.central;

public class CentralIndisponivelException extends RuntimeException {

    public CentralIndisponivelException(String message) {
        super(message);
    }

    public CentralIndisponivelException(String message, Throwable cause) {
        super(message, cause);
    }
}
