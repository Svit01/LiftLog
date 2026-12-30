import * as api from './api.js';
import { $, createElement, formatDate, formatSet, setExerciseImage, showToast, todayIso } from './ui.js';

let editingId = null;

function updateExercisePicture() {
    const exercise = $('exercise').value.trim();
    const image = $('exercise-picture');
    setExerciseImage(image, exercise);
}

// Use the same half-kilogram rule for duplicating and saving a set.
function validWeight(kg) {
    return Number.isFinite(kg) && kg >= 0 && kg <= 1000 &&
        Number.isInteger(kg * 2);
}

const weightMessage = 'Use 0 to 1000 kg in 0.5 kg steps.';

// Workout sets

function addSetRow(reps = '', weight = '', afterRow = null) {
    const list = $('sets-list');
    if (list.children.length >= 20) {
        return;
    }
    const row = $('set-template').content.firstElementChild.cloneNode(true);
    const repsInput = row.querySelector('.reps');
    const weightInput = row.querySelector('.weight');
    const remove = row.querySelector('button');
    repsInput.value = reps;
    weightInput.value = weight;
    const copy = createElement('button', 'btn btn-icon duplicate-set', '⧉');
    copy.type = 'button';
    copy.title = 'Duplicate set';
    copy.addEventListener('click', () => {
        if (!repsInput.value || !repsInput.checkValidity()) {
            showToast('Enter 1 to 100 reps first.');
            return;
        }
        if (weightInput.value === '' || !validWeight(Number(weightInput.value))) {
            showToast(weightMessage);
            return;
        }
        addSetRow(repsInput.value, weightInput.value, row);
    });
    row.insertBefore(copy, remove);
    remove.addEventListener('click', () => {
        row.remove();
        if (!list.children.length) {
            addSetRow();
        }
        renumberSets();
    });
    if (afterRow) {
        afterRow.after(row);
    } else {
        list.append(row);
    }
    renumberSets();
    return row;
}

function renumberSets() {
    const rows = $('sets-list').children;
    const full = rows.length >= 20;
    Array.from(rows).forEach((row, index) => {
        const number = index + 1;
        const copy = row.querySelector('.duplicate-set');
        row.querySelector('.set-number').textContent = number;
        copy.disabled = full;
        copy.setAttribute('aria-label', 'Duplicate set ' + number);
    });
    $('add-set').disabled = full;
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
        if (!validWeight(set.weightKg)) {
            errors.push(`Set ${index + 1}: ${weightMessage}`);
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
    editingId = null;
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

export function startEditing(workout) {
    editingId = workout.id;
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

async function handleSubmit(event, onSaved) {
    const wasEditing = editingId !== null;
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
        if (editingId !== null) {
            await api.updateWorkout(editingId, workout);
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
        await onSaved(workout.date, wasEditing);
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
    if (!name || editingId !== null) {
        box.hidden = true;
        return;
    }
    try {
        const result = await api.lastSession(name);
        if (
            $('exercise').value.trim() !== name ||
            editingId !== null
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

export function resetIfEditing(id) {
    if (editingId === id) {
        resetForm();
    }
}

export function initWorkout(onSaved) {
    $('workout-form').addEventListener('submit', event => handleSubmit(event, onSaved));
    $('add-set').addEventListener('click', () => {
        const row = addSetRow();
        row?.querySelector('.reps').focus();
    });
    $('cancel-edit').addEventListener('click', resetForm);
    $('exercise').addEventListener('input', () => {
        updateExercisePicture();
        scheduleLastSession();
    });
    resetForm();
}