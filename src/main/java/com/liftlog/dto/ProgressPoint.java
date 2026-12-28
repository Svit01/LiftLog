package com.liftlog.dto;

import java.time.LocalDate;

public record ProgressPoint(
        LocalDate date,
        double topWeightKg,
        double volumeKg) {
}