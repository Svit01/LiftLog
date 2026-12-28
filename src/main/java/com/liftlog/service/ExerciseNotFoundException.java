package com.liftlog.service;

public class ExerciseNotFoundException extends RuntimeException {

    public ExerciseNotFoundException(String exercise) {
        super("No workouts found for exercise '" + exercise + "'");
    }
}
