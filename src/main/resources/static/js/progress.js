import * as api from './api.js';
import { renderLineChart } from './chart.js';
import { $, createElement, formatNumber, formatWeight, setExerciseImage } from './ui.js';

let metric = 'weight';
let progressPoints = [];

// Progress statistics

function createStat(value, label) {
    const box = createElement('div', 'stat');
    box.append(
        createElement('span', 'stat-value', value),
        createElement('span', 'stat-label', label)
    );
    return box;
}

// The server returns one point per training day with both measurements.
// Switching the display does not require another request.

function renderProgress() {
    const volume = metric === 'volume';
    const title = volume ? 'Training volume' : 'Maximum weight';
    const chart = $('progress-chart');
    const description = $('metric-description');
    document.querySelectorAll('.metric-btn').forEach(button => {
        const selected = button.dataset.metric === metric;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('active', selected);
    });
    description.textContent = volume
        ? 'Total weight per training day. Each set adds reps × weight in kg.'
        : 'Heaviest weight lifted for this exercise on each training day, in kg.';
    const points = progressPoints.map(point => ({
        date: point.date,
        value: volume ? point.volumeKg : point.topWeightKg
    }));
    const first = points[0].value;
    const latest = points[points.length - 1].value;
    const best = Math.max(...points.map(point => point.value));
    const change = formatWeight(latest - first);
    $('progress-stats').replaceChildren(
        createStat(formatNumber(first), 'kg first day'),
        createStat(formatNumber(latest), 'kg latest day'),
        createStat(formatNumber(best), volume ? 'kg highest volume' : 'kg best lift'),
        createStat((change > 0 ? '+' : '') + formatNumber(change), 'kg change since first day')
    );
    chart.setAttribute('aria-label',
        title + ' for ' + $('progress-exercise').value + '. ' +
        points.map(point => point.date + ': ' + formatNumber(point.value) + ' kg').join(', ')
    );
    renderLineChart(chart, points);
}

// Ignore outdated results if the user quickly changes exercises.
let progressRequest = 0;

export async function loadProgress() {
    const request = ++progressRequest;
    const name = $('progress-exercise').value;
    const image = $('progress-picture');
    const message = $('progress-empty');
    progressPoints = [];
    $('progress-stats').replaceChildren();
    $('progress-chart').replaceChildren();
    $('progress-chart').hidden = true;
    $('progress-controls').hidden = true;
    $('metric-description').hidden = true;
    image.hidden = !name;
    message.hidden = false;
    if (!name) {
        message.textContent = 'Log an exercise to see your progress here.';
        return;
    }
    setExerciseImage(image, name);
    message.textContent = 'Loading progress…';
    try {
        const data = await api.progress(name);
        if (request !== progressRequest || $('progress-exercise').value !== name) {
            return;
        }
        if (!data.points.length) {
            message.textContent = 'No training data for this exercise yet.';
            return;
        }
        progressPoints = data.points;
        message.hidden = true;
        $('progress-controls').hidden = false;
        $('metric-description').hidden = false;
        $('progress-chart').hidden = false;
        renderProgress();
    } catch (error) {
        if (request === progressRequest) {
            message.hidden = false;
            message.textContent = error.message;
        }
    }
}

export function initProgress() {
    $('progress-exercise').addEventListener('change', loadProgress);
    document.querySelectorAll('.metric-btn').forEach(button => {
        button.addEventListener('click', () => {
            if (progressPoints.length) {
                metric = button.dataset.metric;
                renderProgress();
            }
        });
    });
}