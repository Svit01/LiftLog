package com.liftlog.dto;

import java.util.List;

public record ProgressResponse(
        String exercise,
        List<ProgressPoint> points,
        double firstKg,
        double latestKg,
        double bestKg) {
}