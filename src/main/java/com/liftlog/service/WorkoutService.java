package com.liftlog.service;

import com.liftlog.dto.LastSessionResponse;
import com.liftlog.dto.ProgressPoint;
import com.liftlog.dto.ProgressResponse;
import com.liftlog.dto.SetRequest;
import com.liftlog.dto.WeeklySummary;
import com.liftlog.dto.WorkoutRequest;
import com.liftlog.dto.WorkoutResponse;
import com.liftlog.model.Workout;
import com.liftlog.model.WorkoutSet;
import com.liftlog.repository.WorkoutRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;


// Handles workout management, progress tracking and weekly statistics.
@Service
@Transactional
public class WorkoutService {

    private final WorkoutRepository repository;
    private final Clock clock;

    public WorkoutService(WorkoutRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    // Workouts

    @Transactional(readOnly = true)
    public List<WorkoutResponse> list() {
        return repository.findAllByOrderByDateDescIdDesc()
                .stream()
                .map(WorkoutResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkoutResponse get(long id) {
        return WorkoutResponse.from(find(id));
    }

    public WorkoutResponse create(WorkoutRequest request) {
        Workout workout = new Workout(
                request.date(),
                canonicalExerciseName(request.exercise()),
                toSets(request.sets()),
                cleanNote(request.note())
        );

        return WorkoutResponse.from(repository.save(workout));
    }

    public WorkoutResponse update(long id, WorkoutRequest request) {
        Workout workout = find(id);

        workout.update(
                request.date(),
                canonicalExerciseName(request.exercise()),
                toSets(request.sets()),
                cleanNote(request.note())
        );

        return WorkoutResponse.from(repository.save(workout));
    }

    public void delete(long id) {
        repository.delete(find(id));
    }

    // Exercises.

    @Transactional(readOnly = true)
    public List<String> exercises() {
        return repository.findDistinctExercises();
    }

    @Transactional(readOnly = true)
    public LastSessionResponse lastSession(String exercise) {
        String name = normalize(exercise);

        if (name.isEmpty()) {
            return LastSessionResponse.notFound();
        }

        return repository
                .findFirstByExerciseIgnoreCaseOrderByDateDescIdDesc(name)
                .map(w -> new LastSessionResponse(true, WorkoutResponse.from(w)))
                .orElse(LastSessionResponse.notFound());
    }

    // Progress

    @Transactional(readOnly = true)
    public ProgressResponse progress(String exercise) {
        List<Workout> workouts = repository
                .findByExerciseIgnoreCaseOrderByDateAscIdAsc(normalize(exercise));

        if (workouts.isEmpty()) {
            throw new ExerciseNotFoundException(exercise);
        }
// Group workouts by date and keep the progress points in chronological order.
        Map<LocalDate, ProgressPoint> byDay = new TreeMap<>();

        for (Workout workout : workouts) {
            LocalDate date = workout.getDate();

            ProgressPoint previous = byDay.getOrDefault(
                    date, new ProgressPoint(date, 0, 0)
            );

            double topWeight = Math.max(
                    previous.topWeightKg(), workout.topWeightKg()
            );

            double volume = previous.volumeKg() + workout.volumeKg();

            byDay.put(date, new ProgressPoint(date, topWeight, volume));
        }

        List<ProgressPoint> points = List.copyOf(byDay.values());

        double best = points.stream()
                .mapToDouble(ProgressPoint::topWeightKg)
                .max()
                .orElse(0);

        return new ProgressResponse(
                workouts.get(0).getExercise(),
                points,
                points.get(0).topWeightKg(),
                points.get(points.size() - 1).topWeightKg(),
                best
        );
    }

    // Weekly summary

    @Transactional(readOnly = true)
    public WeeklySummary weeklySummary() {
        LocalDate today = LocalDate.now(clock);
        LocalDate weekStart = startOfWeek(today);
        LocalDate weekEnd = weekStart.plusDays(6);

        List<Workout> thisWeek = repository.findByDateBetween(
                weekStart, weekEnd
        );

        List<Workout> lastWeek = repository.findByDateBetween(
                weekStart.minusWeeks(1), weekStart.minusDays(1)
        );

        double volume = round1(
                thisWeek.stream().mapToDouble(Workout::volumeKg).sum()
        );

        double previousVolume = round1(
                lastWeek.stream().mapToDouble(Workout::volumeKg).sum()
        );
// Calculate the percentage change only when the previous week's volume is above zero.
        Integer changePercent = previousVolume > 0
                ? (int) Math.round((volume - previousVolume) / previousVolume * 100)
                : null;

        return new WeeklySummary(
                weekStart,
                weekEnd,
                (int) thisWeek.stream().map(Workout::getDate).distinct().count(),
                thisWeek.size(),
                thisWeek.stream().mapToInt(w -> w.getSets().size()).sum(),
                thisWeek.stream().mapToInt(Workout::totalReps).sum(),
                volume,
                previousVolume,
                changePercent,
                streakWeeks(weekStart)
        );
    }

    private int streakWeeks(LocalDate currentWeekStart) {
        Set<LocalDate> activeWeeks = repository.findDistinctDates()
                .stream()
                .map(WorkoutService::startOfWeek)
                .collect(Collectors.toSet());
// Keep the training streak if the user has not trained yet this week.
        LocalDate week = activeWeeks.contains(currentWeekStart)
                ? currentWeekStart
                : currentWeekStart.minusWeeks(1);

        int streak = 0;

        while (activeWeeks.contains(week)) {
            streak++;
            week = week.minusWeeks(1);
        }

        return streak;
    }

    static LocalDate startOfWeek(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    // Helper methods

    private Workout find(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new WorkoutNotFoundException(id));
    }

    private static List<WorkoutSet> toSets(List<SetRequest> sets) {
        return sets.stream()
                .map(s -> new WorkoutSet(s.reps(), round1(s.weightKg())))
                .toList();
    }

    private String canonicalExerciseName(String input) {
        String name = normalize(input);

        return repository.findDistinctExercises()
                .stream()
                .filter(existing -> existing.equalsIgnoreCase(name))
                .findFirst()
                .orElse(name);
    }

    private static String normalize(String text) {
        return text == null ? "" : text.trim().replaceAll("\\s+", " ");
    }

    private static String cleanNote(String note) {
        String cleaned = normalize(note);
        return cleaned.isEmpty() ? null : cleaned;
    }

    private static double round1(double value) {
        return Math.round(value * 10) / 10.0;
    }
}