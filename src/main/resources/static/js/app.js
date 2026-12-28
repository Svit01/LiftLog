import * as api from './api.js';
import { renderLineChart } from './chart.js';
import { getExerciseImage } from './exercises.js';

// Helper functions

const $ = id => document.getElementById(id);

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function todayIso() {

    const now = new Date();

    return new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
}

function formatDate(date) {

    return new Date(date + 'T00:00:00')
        .toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
}

function formatWeight(value) {
    return Math.round(value * 10) / 10;
}

function formatNumber(value) {
    return Math.round(value).toLocaleString('en-GB');
}

function formatSet(set) {
    return `${set.reps} × ${formatWeight(set.weightKg)} kg`;
}

// Application state

const state = {
    workouts: [],
    exercises: [],
    editingId: null
};

// Exercise images

function setExerciseImage(image, exercise) {

    const source = getExerciseImage(exercise);

    image.onerror = () => {
        image.onerror = null;
        image.src = 'img/exercises/generic.svg';
    };

    if (image.getAttribute('src') !== source) {
        image.src = source;
    }
}

function updateExercisePicture() {

    const exercise = $('exercise').value.trim();
    const image = $('exercise-picture');

    setExerciseImage(image, exercise);
}

function createExercisePicture(exercise) {

    const image = createElement('img', 'exercise-pic');

    image.alt = '';
    image.width = 65;
    image.height = 65;
    image.loading = 'lazy';

    setExerciseImage(image, exercise);

    return image;
}

// Notifications

let toastTimer;

function showToast(message) {

    const toast = $('toast');

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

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

// Workout sets

function addSetRow(reps = '', weight = '') {

    const list = $('sets-list');

    const row = $('set-template')
        .content.firstElementChild.cloneNode(true);

    row.querySelector('.reps').value = reps;

    row.querySelector('.weight').value = weight;

    row.querySelector('button').addEventListener('click', () => {

        row.remove();

        if (list.children.length === 0) {
            addSetRow();
        }

        renumberSets();
    });

    list.append(row);

    renumberSets();

    return row;
}

function renumberSets() {

    const rows = $('sets-list').children;

    Array.from(rows).forEach((row, index) => {
        row.querySelector('.set-number').textContent = index + 1;
    });

    $('add-set').disabled = rows.length >= 20;
}

function fillSets(sets) {

    $('sets-list').replaceChildren();

    if (sets.length === 0) {
        addSetRow();
        return;
    }

    sets.forEach(set => {
        addSetRow(set.reps, set.weightKg);
    });
}

// Read form

function readForm() {

    const rows = document.querySelectorAll('#sets-list .set-row');

    const sets = Array.from(rows).map(row => {

        const reps = row.querySelector('.reps').value;

        const weight = row.querySelector('.weight').value;

        return {
            reps: reps === '' ? null : Number(reps),
            weightKg: weight === '' ? null : Number(weight)
        };
    });

    return {
        date: $('date').value,
        exercise: $('exercise').value.trim(),
        sets: sets,
        note: $('note').value.trim()
    };
}

// Validation

function validateForm(workout) {

    const errors = [];

    if (!workout.date) {
        errors.push('Please enter a date.');
    }

    if (workout.date > todayIso()) {
        errors.push('The date cannot be in the future.');
    }

    if (!workout.exercise) {
        errors.push('Please enter an exercise.');
    }

    if (workout.sets.length === 0) {
        errors.push('Add at least one set.');
    }

    if (workout.sets.length > 20) {
        errors.push('Maximum 20 sets per workout.');
    }

    workout.sets.forEach((set, index) => {

        if (
            !Number.isInteger(set.reps) ||
            set.reps < 1 ||
            set.reps > 100
        ) {
            errors.push(
                `Set ${index + 1}: Reps must be between 1 and 100.`
            );
        }

        if (
            !Number.isFinite(set.weightKg) ||
            set.weightKg < 0 ||
            set.weightKg > 1000
        ) {
            errors.push(
                `Set ${index + 1}: Weight must be between 0 and 1000 kg.`
            );
        }
    });

    return errors;
}

function showFormErrors(title, details = []) {

    const box = $('form-message');

    box.replaceChildren();

    box.append(createElement('strong', null, title));

    if (details.length > 0) {

        const list = createElement('ul');

        details.forEach(detail => {
            list.append(createElement('li', null, detail));
        });

        box.append(list);
    }

    box.hidden = false;
}

// Reset form

function resetForm() {

    state.editingId = null;

    $('workout-form').reset();

    $('date').value = todayIso();

    $('date').max = todayIso();

    fillSets([]);

    $('form-title').textContent = 'Log a workout';

    $('save-button').textContent = 'Save workout';

    $('cancel-edit').hidden = true;

    $('form-message').hidden = true;

    $('last-session').hidden = true;

    updateExercisePicture();
}

// Edit workout

function startEditing(workout) {

    state.editingId = workout.id;

    $('date').value = workout.date;

    $('exercise').value = workout.exercise;

    $('note').value = workout.note || '';

    fillSets(workout.sets);

    $('form-title').textContent = `Edit ${workout.exercise}`;

    $('save-button').textContent = 'Save changes';

    $('cancel-edit').hidden = false;

    $('form-message').hidden = true;

    $('last-session').hidden = true;

    updateExercisePicture();

    location.hash = '#log';
}

// Save workout

async function handleSubmit(event) {

    event.preventDefault();

    $('form-message').hidden = true;

    const workout = readForm();

    const errors = validateForm(workout);

    if (errors.length > 0) {

        showFormErrors('Please check your input', errors);

        return;
    }

    const button = $('save-button');

    button.disabled = true;

    try {

        if (state.editingId !== null) {

            await api.updateWorkout(state.editingId, workout);

            showToast('Workout updated');

        } else {

            await api.createWorkout(workout);

            showToast('Workout saved');
        }

        resetForm();

    } catch (error) {

        showFormErrors(error.message, error.details);

        return;

    } finally {

        button.disabled = false;
    }

    try {

        await refresh();

    } catch (error) {

        showToast('Workout saved. Refresh the page to reload your data.');
    }
}

// Previous workout

let lastSessionTimer;

function scheduleLastSession() {

    clearTimeout(lastSessionTimer);

    $('last-session').hidden = true;

    lastSessionTimer = setTimeout(showLastSession, 300);
}

async function showLastSession() {

    const name = $('exercise').value.trim();

    const box = $('last-session');

    if (!name || state.editingId !== null) {

        box.hidden = true;

        return;
    }

    try {

        const result = await api.lastSession(name);

        if (
            $('exercise').value.trim() !== name ||
            state.editingId !== null
        ) {
            return;
        }

        if (!result.found) {

            box.hidden = true;

            return;
        }

        const workout = result.workout;

        const text = createElement('div');

        text.append(
            createElement(
                'strong',
                null,
                `Last time (${formatDate(workout.date)})`
            )
        );

        text.append(
            document.createTextNode(
                workout.sets.map(formatSet).join(' · ')
            )
        );

        const copyButton = createElement(
            'button',
            'btn btn-secondary btn-small',
            'Use these sets'
        );

        copyButton.type = 'button';

        copyButton.addEventListener('click', () => {
            fillSets(workout.sets);
        });

        box.replaceChildren(text, copyButton);

        box.hidden = false;

    } catch {

        if ($('exercise').value.trim() === name) {
            box.hidden = true;
        }
    }
}

// Workout history

function renderHistory() {

    const list = $('history-list');

    list.replaceChildren();

    $('history-empty').hidden = state.workouts.length > 0;

    const count = state.workouts.length;

    $('history-count').textContent = count
        ? `${count} ${count === 1 ? 'entry' : 'entries'}`
        : '';

    let currentDate;

    let entries;

    for (const workout of state.workouts) {

        if (workout.date !== currentDate) {

            currentDate = workout.date;

            const day = createElement('section', 'history-day');

            entries = createElement('div', 'entries');

            day.append(
                createElement('h2', null, formatDate(currentDate)),
                entries
            );

            list.append(day);
        }

        entries.append(historyCard(workout));
    }
}

// History cards

function historyCard(workout) {

    const card = createElement('article', 'entry');

    const top = createElement('div', 'entry-top');

    const image = createExercisePicture(workout.exercise);

    const title = createElement(
        'span',
        'entry-title',
        workout.exercise
    );

    const volume = createElement(
        'span',
        'entry-volume',
        `${formatNumber(workout.volumeKg)} kg total`
    );

    top.append(image, title, volume);

    const chips = createElement('div', 'chips');

    workout.sets.forEach(set => {

        chips.append(
            createElement('span', 'chip', formatSet(set))
        );
    });

    card.append(top, chips);

    if (workout.note) {

        card.append(
            createElement('p', 'entry-note', workout.note)
        );
    }

    const actions = createElement('div', 'entry-actions');

    const editButton = createElement(
        'button',
        'btn btn-secondary btn-small',
        'Edit'
    );

    editButton.type = 'button';

    editButton.addEventListener('click', () => {
        startEditing(workout);
    });

    const deleteButton = createElement(
        'button',
        'btn btn-danger btn-small',
        'Delete'
    );

    deleteButton.type = 'button';

    deleteButton.addEventListener('click', () => {
        removeWorkout(workout);
    });

    actions.append(editButton, deleteButton);

    card.append(actions);

    return card;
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

        if (state.editingId === workout.id) {
            resetForm();
        }

        showToast('Workout deleted');

        await refresh();

    } catch (error) {

        showToast(error.message);
    }
}

// Exercise suggestions

function renderExerciseOptions() {

    const datalist = $('exercise-list');

    const select = $('progress-exercise');

    const current = select.value;

    datalist.replaceChildren();

    select.replaceChildren();

    state.exercises.forEach(name => {

        const suggestion = createElement('option');

        suggestion.value = name;

        datalist.append(suggestion);

        const option = createElement('option', null, name);

        option.value = name;

        select.append(option);
    });

    if (state.exercises.includes(current)) {
        select.value = current;
    }
}

// Progress statistics

function createStat(value, label) {

    const box = createElement('div', 'stat');

    box.append(
        createElement('span', 'stat-value', value),
        createElement('span', 'stat-label', label)
    );

    return box;
}

async function loadProgress() {

    const name = $('progress-exercise').value;

    const stats = $('progress-stats');

    const chart = $('progress-chart');

    const image = $('progress-picture');

    $('progress-empty').hidden = Boolean(name);

    if (!name) {

        stats.replaceChildren();

        chart.replaceChildren();

        image.hidden = true;

        return;
    }

    image.hidden = false;

    setExerciseImage(image, name);

    try {

        const data = await api.progress(name);

        if ($('progress-exercise').value !== name) {
            return;
        }

        const change = formatWeight(
            data.latestKg - data.firstKg
        );

        const sessionCount = data.points.length;

        const sessionLabel =
            sessionCount === 1 ? 'session' : 'sessions';

        stats.replaceChildren(

            createStat(
                formatWeight(data.firstKg),
                'kg first session'
            ),

            createStat(
                formatWeight(data.latestKg),
                'kg latest'
            ),

            createStat(
                formatWeight(data.bestKg),
                'kg best'
            ),

            createStat(
                `${change > 0 ? '+' : ''}${change}`,
                `kg in ${sessionCount} ${sessionLabel}`
            )
        );

        chart.setAttribute(
            'aria-label',
            `Top weight progress for ${name}`
        );

        renderLineChart(chart, data.points);

    } catch (error) {

        showToast(error.message);
    }
}

// Refresh application data

async function refresh() {

    const [workouts, exercises] = await Promise.all([
        api.listWorkouts(),
        api.listExercises()
    ]);

    state.workouts = workouts;

    state.exercises = exercises;

    renderHistory();

    renderExerciseOptions();

    await loadWeeklySummary();

    if (!$('view-progress').hidden) {
        await loadProgress();
    }
}

// Start application

function init() {

    $('workout-form').addEventListener('submit', handleSubmit);

    $('add-set').addEventListener('click', () => {

        const row = addSetRow();

        row.querySelector('.reps').focus();
    });

    $('cancel-edit').addEventListener('click', resetForm);

    $('exercise').addEventListener('input', () => {

        updateExercisePicture();

        scheduleLastSession();
    });

    $('progress-exercise').addEventListener('change', loadProgress);

    resetForm();

    showView(location.hash.slice(1) || 'log');

    refresh().catch(error => {
        showToast(error.message);
    });
}

init();
