import * as api from './api.js';
import { $, createElement, formatDate, formatNumber, showToast } from './ui.js';
import { initWorkout, startEditing, resetIfEditing } from './workout.js';
import { initHistory, setHistory, followEditedDate } from './history.js';
import { initProgress, loadProgress } from './progress.js';

// Navigation

function showView(name) {
    const views = ['log', 'history', 'progress'];
    if (!views.includes(name)) {
        name = 'log';
    }
    views.forEach(view => {
        $(`view-${view}`).hidden = view !== name;
    });
    document.querySelectorAll('.tab').forEach(tab => {
        if (tab.dataset.view === name) {
            tab.setAttribute('aria-current', 'page');
        } else {
            tab.removeAttribute('aria-current');
        }
    });
    if (name === 'progress') {
        loadProgress();
    }
    window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => {
    showView(location.hash.slice(1));
});

// Weekly summary

async function loadWeeklySummary() {
    const summary = await api.weeklySummary();
    $('week-range').textContent =
        `${formatDate(summary.weekStart)} – ${formatDate(summary.weekEnd)}`;
    $('stat-days').textContent = summary.workoutDays;
    $('stat-days').nextElementSibling.textContent =
        summary.workoutDays === 1 ? 'workout day' : 'workout days';
    $('stat-sets').textContent = summary.sets;
    $('stat-sets').nextElementSibling.textContent =
        summary.sets === 1 ? 'set' : 'sets';
    $('stat-volume').textContent = formatNumber(summary.volumeKg);
    $('stat-streak').textContent = summary.streakWeeks;
    $('stat-streak').nextElementSibling.textContent = 'week streak';
    const change = $('volume-change');
    change.classList.remove('up', 'down');
    const percentage = summary.volumeChangePercent;
    if (percentage === null || percentage === undefined) {
        change.textContent = summary.volumeKg > 0
            ? 'First tracked week – keep it up!'
            : 'No workouts yet this week. Log one below.';
    } else if (percentage > 0) {
        change.textContent =
            `▲ ${percentage}% more weight lifted than last week`;
        change.classList.add('up');
    } else if (percentage < 0) {
        change.textContent =
            `▼ ${Math.abs(percentage)}% less weight lifted than last week`;
        change.classList.add('down');
    } else {
        change.textContent = 'Same volume as last week.';
    }
}

// Delete workout

async function removeWorkout(workout) {
    const confirmed = confirm(
        `Delete ${workout.exercise} from ${formatDate(workout.date)}?`
    );
    if (!confirmed) {
        return;
    }
    try {
        await api.deleteWorkout(workout.id);
        resetIfEditing(workout.id);
        showToast('Workout deleted');
        await refresh();
    } catch (error) {
        showToast(error.message);
    }
}

// Exercise suggestions

function renderExerciseOptions(exercises) {
    const datalist = $('exercise-list');
    const select = $('progress-exercise');
    const current = select.value;
    datalist.replaceChildren();
    select.replaceChildren();
    exercises.forEach(name => {
        const suggestion = createElement('option');
        suggestion.value = name;
        datalist.append(suggestion);
        const option = createElement('option', null, name);
        option.value = name;
        select.append(option);
    });
    if (exercises.includes(current)) {
        select.value = current;
    }
}

// Refresh application data

async function refresh() {
    const [workouts, exercises] = await Promise.all([
        api.listWorkouts(),
        api.listExercises()
    ]);
    setHistory(workouts);
    renderExerciseOptions(exercises);
    await loadWeeklySummary();
    if (!$('view-progress').hidden) {
        await loadProgress();
    }
}

// Start application

function init() {
    initHistory(startEditing, removeWorkout);
    initProgress();
    initWorkout(async (date, wasEditing) => {
        if (wasEditing) {
            followEditedDate(date);
        }
        await refresh();
    });
    showView(location.hash.slice(1) || 'log');
    refresh().catch(error => {
        showToast(error.message);
    });
}

init();