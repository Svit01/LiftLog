package com.liftlog;

import com.liftlog.model.Workout;
import com.liftlog.model.WorkoutSet;
import com.liftlog.repository.WorkoutRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;

@Component
@Profile("demo")
public class DemoDataLoader implements CommandLineRunner {

    private final WorkoutRepository repository;
    private final Clock clock;

    public DemoDataLoader(WorkoutRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Override
    public void run(String... args) {
// Only generate example workouts when the database is empty.
        if (repository.count() > 0) {
            return;
        }

        List<Workout> workouts = createDemoWorkouts(LocalDate.now(clock));

        repository.saveAll(workouts);
    }

    static List<Workout> createDemoWorkouts(LocalDate today) {

        List<Workout> workouts = new ArrayList<>();

        LocalDate firstMonday = today
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .minusWeeks(5);

        for (int week = 0; week < 6; week++) {

            LocalDate monday = firstMonday.plusWeeks(week);
            LocalDate wednesday = monday.plusDays(2);
            LocalDate friday = monday.plusDays(4);

            // Monday

            if (!monday.isAfter(today)) {

                workouts.add(new Workout(
                        monday,
                        "Bench Press",
                        sets(3, 8, 55 + week * 2.5),
                        week == 5 ? "New best, felt strong" : null
                ));

                workouts.add(new Workout(
                        monday,
                        "Overhead Press",
                        sets(3, 8, 30 + (week / 2) * 2.5),
                        null
                ));
            }

            // Wednesday

            if (!wednesday.isAfter(today)) {

                workouts.add(new Workout(
                        wednesday,
                        "Squat",
                        sets(4, 6, 70 + week * 5),
                        null
                ));
            }

            // Friday

            if (!friday.isAfter(today)) {

                workouts.add(new Workout(
                        friday,
                        "Deadlift",
                        sets(3, 5, 90 + (week / 2) * 10),
                        week == 2 ? "Lower back a bit tight" : null
                ));

                workouts.add(new Workout(
                        friday,
                        "Pull-up",
                        sets(3, 6 + week / 2, 0),
                        null
                ));
            }
        }

        return workouts;
    }

    private static List<WorkoutSet> sets(
            int count, int reps, double weightKg) {

        List<WorkoutSet> sets = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            sets.add(new WorkoutSet(reps, weightKg));
        }

        return sets;
    }
}