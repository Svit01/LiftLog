package com.liftlog;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.time.Clock;
// Main entry point for the LiftLog application.
@SpringBootApplication
public class LiftLogApplication {

    public static void main(String[] args) {
        SpringApplication.run(LiftLogApplication.class, args);
    }

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }
}