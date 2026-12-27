package com.handcricket.arena;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class HandCricketArenaApplication {

    public static void main(String[] args) {
        SpringApplication.run(HandCricketArenaApplication.class, args);
    }
}
