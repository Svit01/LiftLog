package com.liftlog.dto;

import com.liftlog.model.WorkoutSet;

public record SetResponse(int reps, double weightKg) {

    public static SetResponse from(WorkoutSet set) {
        return new SetResponse(set.getReps(), set.getWeightKg());
    }
}