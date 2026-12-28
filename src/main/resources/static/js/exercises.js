const exercises = [
    {
        file: 'bench-press.svg',
        names: ['bench press', 'bench', 'chest press']
    },
    {
        file: 'squat.svg',
        names: ['squat', 'squats']
    },
    {
        file: 'deadlift.svg',
        names: ['deadlift', 'dead lift', 'rdl']
    },
    {
        file: 'overhead-press.svg',
        names: ['overhead press', 'shoulder press', 'military press', 'ohp']
    },
    {
        file: 'pull-up.svg',
        names: ['pull up', 'pullup', 'chin up', 'chinup']
    },
    {
        file: 'push-up.svg',
        names: ['push up', 'pushup', 'press up']
    },
    {
        file: 'lat-pulldown.svg',
        names: ['lat pulldown', 'lat pull down', 'pulldown']
    },
    {
        file: 'leg-press.png',
        names: ['leg press']
    },
    {
        file: 'curl.svg',
        names: ['bicep curl', 'biceps curl', 'hammer curl', 'dumbbell curl']
    },
    {
        file: 'lateral-raise.svg',
        names: ['lateral raise', 'side raise']
    },
    {
        file: 'row.svg',
        names: ['row', 'rowing']
    },
    {
        file: 'dip.svg',
        names: ['dip', 'dips']
    },
    {
        file: 'lunge.svg',
        names: ['lunge', 'lunges']
    },
    {
        file: 'plank.svg',
        names: ['plank']
    }
];

export function getExerciseImage(name) {

    const normalized = name
        .toLowerCase()
        .replace(/-/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const exercise = exercises.find(item =>
        item.names.some(keyword =>
            normalized.split(' ').some((_, index, words) => {
                const remaining = words.slice(index).join(' ');

                return remaining === keyword ||
                    remaining === keyword + 's' ||
                    remaining.startsWith(keyword + ' ');
            })
        )
    );

    const filename = exercise
        ? exercise.file
        : 'generic.svg';

    return `img/exercises/${filename}`;
}