package com.liftlog.web;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:liftlog-api-test",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
@Transactional
class WorkoutApiIntegrationTest {

    private static final String TODAY =
            LocalDate.now().toString();

    private static final String YESTERDAY =
            LocalDate.now().minusDays(1).toString();

    @Autowired
    private MockMvc mvc;

    private String workoutJson(
            String date, String exercise, int reps, double weight) {

        return """
                {
                    "date": "%s",
                    "exercise": "%s",
                    "sets": [
                        {
                            "reps": %d,
                            "weightKg": %s
                        }
                    ],
                    "note": null
                }
                """.formatted(date, exercise, reps, weight);
    }

    private long createWorkout(
            String date,
            String exercise,
            int reps,
            double weight) throws Exception {

        MvcResult result = mvc.perform(
                post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(workoutJson(date, exercise, reps, weight))
        )
                .andExpect(status().isCreated())
                .andReturn();

        String location = result.getResponse().getHeader("Location");

        return Long.parseLong(
                location.substring(location.lastIndexOf('/') + 1)
        );
    }

    // Test 14

    @Test
    void createWorkout() throws Exception {

        mvc.perform(post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "date": "%s",
                                    "exercise": "Bench Press",
                                    "sets": [
                                        {"reps": 8, "weightKg": 60},
                                        {"reps": 6, "weightKg": 62.5}
                                    ],
                                    "note": "Felt strong"
                                }
                                """.formatted(TODAY)))
                .andExpect(status().isCreated())
                .andExpect(header().string(
                        "Location", startsWith("/api/workouts/")))
                .andExpect(jsonPath("$.exercise").value("Bench Press"))
                .andExpect(jsonPath("$.date").value(TODAY))
                .andExpect(jsonPath("$.sets", hasSize(2)))
                .andExpect(jsonPath("$.topWeightKg").value(62.5))
                .andExpect(jsonPath("$.volumeKg").value(855.0));
    }

    // Test 15

    @Test
    void rejectInvalidWorkout() throws Exception {

        mvc.perform(post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "date": "%s",
                                    "exercise": " ",
                                    "sets": [
                                        {"reps": 0, "weightKg": 60},
                                        {"reps": 5, "weightKg": -5}
                                    ]
                                }
                                """.formatted(TODAY)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error")
                        .value("Please check your input"))
                .andExpect(jsonPath("$.details",
                        hasItem("Exercise is required")))
                .andExpect(jsonPath("$.details",
                        hasItem("Set 1: reps must be between 1 and 100")))
                .andExpect(jsonPath("$.details",
                        hasItem("Set 2: weight must be between 0 and 1000 kg")));
    }

    // Test 16

    @Test
    void rejectFutureDateAndNoSets() throws Exception {

        String tomorrow = LocalDate.now().plusDays(1).toString();

        mvc.perform(post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "date": "%s",
                                    "exercise": "Squat",
                                    "sets": []
                                }
                                """.formatted(tomorrow)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details",
                        hasItem("Date cannot be in the future")))
                .andExpect(jsonPath("$.details",
                        hasItem("Add at least one set")));
    }

    // Test 17

    @Test
    void rejectUnreadableBody() throws Exception {

        mvc.perform(post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error",
                        containsString("could not be read")));

        mvc.perform(post("/api/workouts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(workoutJson(
                                "15.12.2026", "Squat", 5, 80)))
                .andExpect(status().isBadRequest());
    }

    // Test 18

    @Test
    void listWorkouts() throws Exception {

        createWorkout(YESTERDAY, "Squat", 5, 80);
        createWorkout(TODAY, "Deadlift", 5, 100);

        mvc.perform(get("/api/workouts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].exercise").value("Deadlift"))
                .andExpect(jsonPath("$[1].exercise").value("Squat"));
    }

    // Test 19

    @Test
    void updateAndDeleteWorkout() throws Exception {

        long id = createWorkout(YESTERDAY, "Squat", 5, 80);

        mvc.perform(put("/api/workouts/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(workoutJson(
                                YESTERDAY, "Squat", 5, 85)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topWeightKg").value(85.0));

        mvc.perform(delete("/api/workouts/" + id))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/workouts/" + id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error",
                        containsString("not found")));
    }

    // Test 20

    @Test
    void unknownWorkoutIds() throws Exception {

        mvc.perform(get("/api/workouts/12345"))
                .andExpect(status().isNotFound());

        mvc.perform(put("/api/workouts/12345")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(workoutJson(
                                TODAY, "Squat", 5, 80)))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/workouts/12345"))
                .andExpect(status().isNotFound());
    }

    // Test 21

    @Test
    void lastSessionAndProgress() throws Exception {

        createWorkout(YESTERDAY, "Bench Press", 8, 60);
        createWorkout(TODAY, "Bench Press", 8, 62.5);

        mvc.perform(get("/api/exercises/last")
                        .param("name", "bench press"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.found").value(true))
                .andExpect(jsonPath("$.workout.topWeightKg")
                        .value(62.5));

        mvc.perform(get("/api/exercises/last")
                        .param("name", "Lunges"))
                .andExpect(jsonPath("$.found").value(false));

        mvc.perform(get("/api/exercises"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0]").value("Bench Press"));

        mvc.perform(get("/api/progress")
                        .param("exercise", "Bench Press"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.points", hasSize(2)))
                .andExpect(jsonPath("$.firstKg").value(60.0))
                .andExpect(jsonPath("$.latestKg").value(62.5));

        mvc.perform(get("/api/progress")
                        .param("exercise", "Lunges"))
                .andExpect(status().isNotFound());

        mvc.perform(get("/api/progress"))
                .andExpect(status().isBadRequest());
    }

    // Test 22

    @Test
    void weeklySummary() throws Exception {

        createWorkout(TODAY, "Squat", 10, 50);

        mvc.perform(get("/api/stats/weekly"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workoutDays").value(1))
                .andExpect(jsonPath("$.sets").value(1))
                .andExpect(jsonPath("$.volumeKg").value(500.0))
                .andExpect(jsonPath("$.streakWeeks").value(1));
    }

    // Test 23

    @Test
    void servesFrontend() throws Exception {

        mvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(
                        containsString("<title>LiftLog</title>")));

        mvc.perform(get("/js/app.js"))
                .andExpect(status().isOk());
    }

    // Test 25

    @Test
    void unknownPageReturnsNotFound() throws Exception {

        mvc.perform(get("/does-not-exist.html"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error",
                        containsString("Not found")));
    }

    // Test 26

    @Test
    void frontendResourcesAreAvailable() throws Exception {

        mvc.perform(get("/css/style.css"))
                .andExpect(status().isOk());

        mvc.perform(get("/js/api.js"))
                .andExpect(status().isOk());

        mvc.perform(get("/js/chart.js"))
                .andExpect(status().isOk());
    }
}