package com.liftlog;

import com.liftlog.model.Workout;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DemoDataLoaderTest {

    @Test
    void demoDataIsRealistic() {

        LocalDate today = LocalDate.of(2026, 12, 18);

        List<Workout> workouts =
                DemoDataLoader.createDemoWorkouts(today);

        assertThat(workouts).isNotEmpty();

        assertThat(workouts)
                .allMatch(w -> !w.getDate().isAfter(today));

        assertThat(workouts)
                .extracting(Workout::getDate)
                .allMatch(date -> !date.isBefore(today.minusWeeks(6)));

        List<Double> bench = workouts.stream()
                .filter(w -> w.getExercise().equals("Bench Press"))
                .map(Workout::topWeightKg)
                .toList();

        assertThat(bench).hasSize(6).isSorted();
        assertThat(bench.get(5)).isGreaterThan(bench.get(0));
    }
}