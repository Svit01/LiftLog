import { $, createElement, createExercisePicture, formatDate, formatNumber, formatSet, todayIso } from './ui.js';

let workouts = [];
let startEditing;
let removeWorkout;

export function setHistory(entries) {
    workouts = entries;
    renderHistory();
}

// Follow an edited workout when its date changes.
export function followEditedDate(date) {
    if (selectedDay) {
        selectedDay = date;
        calendarMonth = date.slice(0, 7);
    }
}

// History calendar. Keep dates in local time to match the workout form.

let calendarMonth = todayIso().slice(0, 7);
let selectedDay = '';

function changeMonth(offset) {
    const month = new Date(calendarMonth + '-01T12:00:00');
    month.setMonth(month.getMonth() + offset);
    calendarMonth = month.getFullYear() + '-' +
        String(month.getMonth() + 1).padStart(2, '0');
    selectedDay = '';
    renderHistory();
}

function renderCalendar() {
    const first = new Date(calendarMonth + '-01T12:00:00');
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const today = todayIso();
    const grid = $('calendar-days');
    const dates = new Set(workouts.map(workout => workout.date));
    let activeDays = 0;
    $('calendar-month').textContent = first.toLocaleDateString('en-GB', {
        month: 'long', year: 'numeric'
    });
    grid.replaceChildren();
    for (let day = 1; day <= days; day++) {
        const date = calendarMonth + '-' + String(day).padStart(2, '0');
        const trained = dates.has(date);
        const button = createElement('button', 'calendar-day', day);
        button.type = 'button';
        button.disabled = date > today;
        button.setAttribute('aria-pressed', String(date === selectedDay));
        button.setAttribute('aria-label', formatDate(date) +
            (trained ? ', workout logged' : ', no workouts logged'));
        // Monday is the first column of the week.
        if (day === 1) {
            button.style.gridColumnStart = (first.getDay() + 6) % 7 + 1;
        }
        if (trained) {
            activeDays++;
            button.classList.add('trained');
        }
        if (date === today) {
            button.setAttribute('aria-current', 'date');
        }
        button.addEventListener('click', () => {
            selectedDay = selectedDay === date ? '' : date;
            renderHistory();
            grid.children[day - 1].focus({ preventScroll: true });
        });
        grid.append(button);
    }
    $('calendar-total').textContent = activeDays +
        (activeDays === 1 ? ' workout day' : ' workout days') + ' this month';
    $('calendar-all').disabled = !selectedDay;
    $('calendar-filter').textContent = selectedDay
        ? formatDate(selectedDay) : 'All workouts';
}

export function initHistory(onEdit, onDelete) {
    startEditing = onEdit;
    removeWorkout = onDelete;
    $('calendar-prev').addEventListener('click', () => changeMonth(-1));
    $('calendar-next').addEventListener('click', () => changeMonth(1));
    $('calendar-all').addEventListener('click', () => {
        selectedDay = '';
        renderHistory();
    });
    $('calendar-today').addEventListener('click', () => {
        calendarMonth = todayIso().slice(0, 7);
        selectedDay = '';
        renderHistory();
    });
}

// Workout history

function renderHistory() {
    renderCalendar();
    const visible = selectedDay
        ? workouts.filter(workout => workout.date === selectedDay)
        : workouts;
    const list = $('history-list');
    list.replaceChildren();
    $('history-empty').hidden = visible.length > 0;
    $('history-empty').textContent = selectedDay
        ? 'No workouts logged on this date.'
        : 'No workouts yet. Log your first one on the Log tab.';
    const count = visible.length;
    $('history-count').textContent = count
        ? `${count} ${count === 1 ? 'entry' : 'entries'}`
        : '0 entries';
    let currentDate;
    let entries;
    for (const workout of visible) {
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