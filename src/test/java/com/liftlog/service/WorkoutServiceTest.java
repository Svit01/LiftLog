package com.liftlog.service;

import com.liftlog.dto.LastSessionResponse;
import com.liftlog.dto.ProgressResponse;
import com.liftlog.dto.SetRequest;
import com.liftlog.dto.WeeklySummary;
import com.liftlog.dto.WorkoutRequest;
import com.liftlog.dto.WorkoutResponse;
import com.liftlog.repository.WorkoutRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest(showSql = false)
class WorkoutServiceTest {

    private static final LocalDate TODAY =
            LocalDate.of(2026, 12, 16);

    @Autowired
    private WorkoutRepository repository;

    private WorkoutService service;

    @BeforeEach
    void setUp() {

        Clock fixed = Clock.fixed(
                TODAY.atStartOfDay(ZoneId.systemDefault()).toInstant(),
                ZoneId.systemDefault()
        );

        service = new WorkoutService(repository, fixed);
    }

    private WorkoutRequest request(
            LocalDate date, String exercise, SetRequest... sets) {

        return new WorkoutRequest(date, exercise, List.of(sets), null);
    }

    private SetRequest set(int reps, double weightKg) {
        return new SetRequest(reps, weightKg);
    }

    // Test 1

    @Test
    void createWorkout() {

        WorkoutResponse saved = service.create(
                request(TODAY, "Bench Press", set(8, 60), set(6, 62.5))
        );

        assertThat(saved.id()).isNotNull();
        assertThat(saved.topWeightKg()).isEqualTo(62.5);
        assertThat(saved.volumeKg()).isEqualTo(855);
        assertThat(service.list()).hasSize(1);
    }

    // Test 2

    @Test
    void exerciseNamesAreUnified() {

        service.create(
                request(TODAY.minusDays(2), "Bench Press", set(8, 60))
        );

        WorkoutResponse second = service.create(
                request(TODAY, "  bench   PRESS ", set(8, 62.5))
        );

        assertThat(second.exercise()).isEqualTo("Bench Press");

        assertThat(service.exercises())
                .containsExactly("Bench Press");
    }

    // Test 3

    @Test
    void listIsNewestFirst() {

        service.create(
                request(TODAY.minusDays(5), "Squat", set(5, 80))
        );

        service.create(
                request(TODAY, "Deadlift", set(5, 100))
        );

        service.create(
                request(TODAY.minusDays(2), "Bench Press", set(8, 60))
        );

        assertThat(service.list())
                .extracting(WorkoutResponse::exercise)
                .containsExactly("Deadlift", "Bench Press", "Squat");
    }

    // Test 4

    @Test
    void updateWorkout() {

        WorkoutResponse created = service.create(
                request(TODAY.minusDays(1), "Squat", set(5, 80))
        );

        WorkoutResponse updated = service.update(
                created.id(),
                new WorkoutRequest(
                        TODAY,
                        "Front Squat",
                        List.of(set(6, 60)),
                        "Lighter today"
                )
        );

        assertThat(updated.date()).isEqualTo(TODAY);
        assertThat(updated.exercise()).isEqualTo("Front Squat");
        assertThat(updated.sets()).hasSize(1);
        assertThat(updated.note()).isEqualTo("Lighter today");
    }

    // Test 5

    @Test
    void deleteWorkout() {

        WorkoutResponse created = service.create(
                request(TODAY, "Squat", set(5, 80))
        );

        service.delete(created.id());

        assertThat(service.list()).isEmpty();

        assertThatThrownBy(() -> service.get(created.id()))
                .isInstanceOf(WorkoutNotFoundException.class);

        assertThatThrownBy(() -> service.delete(999L))
                .isInstanceOf(WorkoutNotFoundException.class);
    }

    // Test 6

    @Test
    void lastSessionReturnsMostRecent() {

        service.create(
                request(TODAY.minusDays(7), "Bench Press", set(8, 57.5))
        );

        service.create(
                request(TODAY.minusDays(2), "Bench Press", set(8, 60))
        );

        LastSessionResponse last = service.lastSession("bench press");

        assertThat(last.found()).isTrue();
        assertThat(last.workout().date()).isEqualTo(TODAY.minusDays(2));
        assertThat(last.workout().topWeightKg()).isEqualTo(60);
    }

    // Test 7

    @Test
    void lastSessionOfNewExercise() {

        assertThat(service.lastSession("Lunges").found()).isFalse();
        assertThat(service.lastSession("   ").found()).isFalse();
    }

    // Test 8

    @Test
    void progressPerDay() {

        service.create(
                request(TODAY.minusDays(14), "Bench Press", set(8, 55))
        );

        service.create(
                request(TODAY.minusDays(7), "Bench Press", set(8, 57.5))
        );

        service.create(
                request(TODAY.minusDays(7), "Bench Press", set(3, 65))
        );

        service.create(
                request(TODAY, "Bench Press", set(8, 60))
        );

        ProgressResponse progress = service.progress("Bench Press");

        assertThat(progress.points()).hasSize(3);

        assertThat(progress.points())
                .extracting(p -> p.topWeightKg())
                .containsExactly(55.0, 65.0, 60.0);

        assertThat(progress.points().get(1).volumeKg()).isEqualTo(655);
        assertThat(progress.firstKg()).isEqualTo(55);
        assertThat(progress.latestKg()).isEqualTo(60);
        assertThat(progress.bestKg()).isEqualTo(65);
    }

    // Test 9

    @Test
    void progressUnknownExercise() {

        assertThatThrownBy(() -> service.progress("Lunges"))
                .isInstanceOf(ExerciseNotFoundException.class);
    }

    // Test 10

    @Test
    void weeklySummaryCalculations() {

        service.create(
                request(LocalDate.of(2026, 12, 9), "Squat", set(10, 100))
        );

        service.create(
                request(LocalDate.of(2026, 12, 14),
                        "Bench Press", set(10, 50), set(10, 50))
        );

        service.create(
                request(LocalDate.of(2026, 12, 14),
                        "Pull-up", set(8, 0))
        );

        service.create(
                request(TODAY, "Squat", set(5, 40))
        );

        WeeklySummary summary = service.weeklySummary();

        assertThat(summary.workoutDays()).isEqualTo(2);
        assertThat(summary.exercises()).isEqualTo(3);
        assertThat(summary.sets()).isEqualTo(4);
        assertThat(summary.reps()).isEqualTo(33);
        assertThat(summary.volumeKg()).isEqualTo(1200);
        assertThat(summary.previousWeekVolumeKg()).isEqualTo(1000);
        assertThat(summary.volumeChangePercent()).isEqualTo(20);
    }

    // Test 11

    @Test
    void streakStopsAtGap() {

        service.create(
                request(LocalDate.of(2026, 11, 16), "Squat", set(5, 80))
        );

        service.create(
                request(LocalDate.of(2026, 12, 1), "Squat", set(5, 80))
        );

        service.create(
                request(LocalDate.of(2026, 12, 8), "Squat", set(5, 80))
        );

        service.create(
                request(TODAY, "Squat", set(5, 80))
        );

        assertThat(service.weeklySummary().streakWeeks()).isEqualTo(3);
    }

    // Test 12

    @Test
    void streakKeptWhenCurrentWeekEmpty() {

        service.create(
                request(LocalDate.of(2026, 12, 1), "Squat", set(5, 80))
        );

        service.create(
                request(LocalDate.of(2026, 12, 8), "Squat", set(5, 80))
        );

        WeeklySummary summary = service.weeklySummary();

        assertThat(summary.workoutDays()).isZero();
        assertThat(summary.streakWeeks()).isEqualTo(2);
        assertThat(summary.volumeChangePercent()).isEqualTo(-100);
    }

    // Test 13

    @Test
    void emptyDatabase() {

        WeeklySummary summary = service.weeklySummary();

        assertThat(summary.workoutDays()).isZero();
        assertThat(summary.volumeKg()).isZero();
        assertThat(summary.volumeChangePercent()).isNull();
        assertThat(summary.streakWeeks()).isZero();
    }
}