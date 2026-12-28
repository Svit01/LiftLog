package com.liftlog.dto;

import com.liftlog.model.Workout;

import java.time.LocalDate;
import java.util.List;

public record WorkoutResponse(
        Long id,
        LocalDate date,
        String exercise,
        List<SetResponse> sets,
        String note,
        double topWeightKg,
        double volumeKg) {

    public static WorkoutResponse from(Workout workout) {
        return new WorkoutResponse(
                workout.getId(),
                workout.getDate(),
                workout.getExercise(),
                workout.getSets().stream().map(SetResponse::from).toList(),
                workout.getNote(),
                workout.topWeightKg(),
                workout.volumeKg());
    }
}