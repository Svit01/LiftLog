package com.liftlog.repository;

import com.liftlog.model.Workout;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface WorkoutRepository extends JpaRepository<Workout, Long> {

    List<Workout> findAllByOrderByDateDescIdDesc();

    Optional<Workout> findFirstByExerciseIgnoreCaseOrderByDateDescIdDesc(String exercise);

    List<Workout> findByExerciseIgnoreCaseOrderByDateAscIdAsc(String exercise);

    List<Workout> findByDateBetween(LocalDate from, LocalDate to);

    @Query("select distinct w.exercise from Workout w order by w.exercise")
    List<String> findDistinctExercises();

    @Query("select distinct w.date from Workout w")
    List<LocalDate> findDistinctDates();
}