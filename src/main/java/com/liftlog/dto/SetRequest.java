package com.liftlog.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record SetRequest(

        @NotNull(message = "reps are required")
        @Min(value = 1, message = "reps must be between 1 and 100")
        @Max(value = 100, message = "reps must be between 1 and 100")
        Integer reps,

        @NotNull(message = "weight is required")
        @DecimalMin(value = "0.0", message = "weight must be between 0 and 1000 kg")
        @DecimalMax(value = "1000.0", message = "weight must be between 0 and 1000 kg")
        Double weightKg) {
}