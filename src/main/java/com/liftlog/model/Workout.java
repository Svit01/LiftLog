package com.liftlog.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "workouts")
public class Workout {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false, length = 60)
    private String exercise;

    @Column(length = 200)
    private String note;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "workout_sets", joinColumns = @JoinColumn(name = "workout_id"))
    // Preserve the original order of sets when loading a workout from the database.
    @OrderColumn(name = "position")
    private List<WorkoutSet> sets = new ArrayList<>();

    protected Workout() {
    }

    public Workout(LocalDate date, String exercise, List<WorkoutSet> sets, String note) {
        update(date, exercise, sets, note);
    }

    public void update(LocalDate date, String exercise, List<WorkoutSet> sets, String note) {
        this.date = date;
        this.exercise = exercise;
        this.sets.clear();
        this.sets.addAll(sets);
        this.note = note;
    }

    public double topWeightKg() {
        return sets.stream().mapToDouble(WorkoutSet::getWeightKg).max().orElse(0);
    }

    public double volumeKg() {
        return sets.stream().mapToDouble(WorkoutSet::volumeKg).sum();
    }

    public int totalReps() {
        return sets.stream().mapToInt(WorkoutSet::getReps).sum();
    }

    public Long getId() {
        return id;
    }

    public LocalDate getDate() {
        return date;
    }

    public String getExercise() {
        return exercise;
    }

    public String getNote() {
        return note;
    }

    public List<WorkoutSet> getSets() {
        return List.copyOf(sets);
    }
}