package com.liftlog.service;
// Thrown when a workout with the requested ID does not exist.
public class WorkoutNotFoundException extends RuntimeException {

    public WorkoutNotFoundException(long id) {
        super("Workout " + id + " not found");
    }
}   