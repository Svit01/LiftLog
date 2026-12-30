import { getExerciseImage } from './exercises.js';

// Helper functions

export const $ = id => document.getElementById(id);

export function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

export function todayIso() {
    const now = new Date();
    return new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
}

export function formatDate(date) {
    return new Date(date + 'T00:00:00')
        .toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
}

export function formatWeight(value) {
    return Math.round(value * 10) / 10;
}

export function formatNumber(value) {
    return value.toLocaleString('en-GB', { maximumFractionDigits: 1 });
}

export function formatSet(set) {
    return `${set.reps} × ${formatNumber(set.weightKg)} kg`;
}

// Exercise images

export function setExerciseImage(image, exercise) {
    const source = getExerciseImage(exercise);
    image.onerror = () => {
        image.onerror = null;
        image.src = 'img/exercises/generic.svg';
    };
    if (image.getAttribute('src') !== source) {
        image.src = source;
    }
}

export function createExercisePicture(exercise) {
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

export function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}