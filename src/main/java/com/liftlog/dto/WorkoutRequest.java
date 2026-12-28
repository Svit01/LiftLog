package com.liftlog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record WorkoutRequest(

        @NotNull(message = "Date is required")
        @PastOrPresent(message = "Date cannot be in the future")
        LocalDate date,

        @NotBlank(message = "Exercise is required")
        @Size(max = 60, message = "Exercise name can be at most 60 characters")
        String exercise,

        @NotEmpty(message = "Add at least one set")
        @Size(max = 20, message = "A workout can have at most 20 sets")
        List<@Valid @NotNull SetRequest> sets,

        @Size(max = 200, message = "Note can be at most 200 characters")
        String note) {
}