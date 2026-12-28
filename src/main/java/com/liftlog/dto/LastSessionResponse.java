package com.liftlog.dto;

public record LastSessionResponse(boolean found, WorkoutResponse workout) {

    public static LastSessionResponse notFound() {
        return new LastSessionResponse(false, null);
    }
}