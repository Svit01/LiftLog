export class ApiError extends Error {

    constructor(message, status, details = []) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

async function request(method, url, body) {

    const options = {
        method,
        headers: {
            Accept: 'application/json'
        }
    };

    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(url, options);
    } catch {
        throw new ApiError(
            'Cannot reach the server. Is LiftLog still running?',
            0
        );
    }

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const message = data?.error || `Request failed (${response.status})`;

        throw new ApiError(
            message,
            response.status,
            data?.details || []
        );
    }

    return data;
}

// Workouts

export function listWorkouts() {
    return request('GET', '/api/workouts');
}

export function createWorkout(workout) {
    return request('POST', '/api/workouts', workout);
}

export function updateWorkout(id, workout) {
    return request('PUT', `/api/workouts/${id}`, workout);
}

export function deleteWorkout(id) {
    return request('DELETE', `/api/workouts/${id}`);
}

// Exercises

export function listExercises() {
    return request('GET', '/api/exercises');
}

export function lastSession(name) {
    return request(
        'GET',
        `/api/exercises/last?name=${encodeURIComponent(name)}`
    );
}

// Progress

export function progress(exercise) {
    return request(
        'GET',
        `/api/progress?exercise=${encodeURIComponent(exercise)}`
    );
}

// Weekly summary

export function weeklySummary() {
    return request('GET', '/api/stats/weekly');
}