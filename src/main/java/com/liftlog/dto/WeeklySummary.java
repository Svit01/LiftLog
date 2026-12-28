package com.liftlog.dto;

import java.time.LocalDate;

public record WeeklySummary(
        LocalDate weekStart,
        LocalDate weekEnd,
        int workoutDays,
        int exercises,
        int sets,
        int reps,
        double volumeKg,
        double previousWeekVolumeKg,
        Integer volumeChangePercent,
        int streakWeeks) {
}