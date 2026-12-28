package com.liftlog.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class WorkoutSet {

    @Column(nullable = false)
    private int reps;

    @Column(name = "weight_kg", nullable = false)
    private double weightKg;

    protected WorkoutSet() {
    }

    public WorkoutSet(int reps, double weightKg) {
        this.reps = reps;
        this.weightKg = weightKg;
    }

    public int getReps() {
        return reps;
    }

    public double getWeightKg() {
        return weightKg;
    }

    public double volumeKg() {
        return reps * weightKg;
    }
}