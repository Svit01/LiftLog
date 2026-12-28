package com.liftlog.web;

import com.liftlog.dto.LastSessionResponse;
import com.liftlog.dto.ProgressResponse;
import com.liftlog.dto.WeeklySummary;
import com.liftlog.dto.WorkoutRequest;
import com.liftlog.dto.WorkoutResponse;
import com.liftlog.service.WorkoutService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;
// Receives HTTP requests from the frontend and passes them to the workout service.
@RestController
@RequestMapping("/api")
public class WorkoutController {

    private final WorkoutService service;

    public WorkoutController(WorkoutService service) {
        this.service = service;
    }

    @GetMapping("/workouts")
    public List<WorkoutResponse> list() {
        return service.list();
    }

    @GetMapping("/workouts/{id}")
    public WorkoutResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping("/workouts")
    public ResponseEntity<WorkoutResponse> create(
            @Valid @RequestBody WorkoutRequest request) {

        WorkoutResponse created = service.create(request);

        return ResponseEntity
                .created(URI.create("/api/workouts/" + created.id()))
                .body(created);
    }

    @PutMapping("/workouts/{id}")
    public WorkoutResponse update(
            @PathVariable long id,
            @Valid @RequestBody WorkoutRequest request) {

        return service.update(id, request);
    }

    @DeleteMapping("/workouts/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/exercises")
    public List<String> exercises() {
        return service.exercises();
    }

    @GetMapping("/exercises/last")
    public LastSessionResponse lastSession(@RequestParam String name) {
        return service.lastSession(name);
    }

    @GetMapping("/progress")
    public ProgressResponse progress(@RequestParam String exercise) {
        return service.progress(exercise);
    }

    @GetMapping("/stats/weekly")
    public WeeklySummary weeklySummary() {
        return service.weeklySummary();
    }
}