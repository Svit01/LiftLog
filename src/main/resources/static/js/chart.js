const SVG_NS = 'http://www.w3.org/2000/svg';

function svgElement(name, attributes = {}) {

    const element = document.createElementNS(SVG_NS, name);

    for (const [key, value] of Object.entries(attributes)) {
        element.setAttribute(key, value);
    }

    return element;
}

function shortDate(date) {

    return new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short'
    });
}

function formatKg(value) {

    return value.toLocaleString('en-GB', {
        maximumFractionDigits: 1
    });
}

// Redraw the chart when the screen width changes.

let observer;

export function renderLineChart(container, points) {

    if (observer) {
        observer.disconnect();
    }

    container.replaceChildren();

    if (!points || !points.length) {
        return;
    }

    let width = container.clientWidth;

    drawChart(container, points);

    if (typeof ResizeObserver !== 'undefined') {

        observer = new ResizeObserver(() => {

            if (container.clientWidth !== width && container.firstChild) {

                width = container.clientWidth;

                drawChart(container, points);
            }
        });

        observer.observe(container);
    }
}

function drawChart(container, points) {

    const width = Math.max(container.clientWidth, 270);

    const height = 280;

    // Calculate the chart range for weight or training volume.

    const values = points.map(
        point => point.value ?? point.topWeightKg
    );

    const low = Math.min(...values);

    const high = Math.max(...values);

    const margin = Math.max(
        1,
        (high - low) * 0.12,
        high * 0.03
    );

    const minimum = Math.max(0, Math.floor(low - margin));

    const maximum = Math.ceil(high + margin);

    // Allow additional space for larger training volume values.

    const digits = formatKg(maximum).length + 2;

    const left = Math.max(46, digits * 7 + 12);

    const right = Math.max(30, digits * 4 + 6);

    const top = 28;

    const bottom = height - 38;

    const chartWidth = width - left - right;

    const svg = svgElement('svg', {

        viewBox: '0 0 ' + width + ' ' + height,
        width: '100%',
        height: height
    });

    // Calculate horizontal position.

    function getX(index) {

        if (points.length === 1) {
            return left + chartWidth / 2;
        }

        return left + index * chartWidth / (points.length - 1);
    }

    // Calculate vertical position.

    function getY(value) {

        return bottom -
            (value - minimum) /
            (maximum - minimum) *
            (bottom - top);
    }

    // Horizontal grid lines and kilogram labels.

    for (let i = 0; i <= 5; i++) {

        const value = minimum + (maximum - minimum) * i / 5;

        const y = getY(value);

        const line = svgElement('line', {

            x1: left,
            x2: width - right,
            y1: y,
            y2: y,
            class: 'grid-line'
        });

        const label = svgElement('text', {

            x: left - 9,
            y: y + 4,
            'text-anchor': 'end',
            class: 'axis-label'
        });

        label.textContent = formatKg(value);

        svg.append(line, label);
    }

    // Chart coordinates.

    const coordinates = values
        .map((value, i) => getX(i) + ',' + getY(value))
        .join(' ');

    // Highlighted area and progress line.

    if (points.length > 1) {

        const area = svgElement('polygon', {

            points: left + ',' + bottom +
                ' ' + coordinates +
                ' ' + (width - right) + ',' + bottom,

            class: 'area'
        });

        svg.append(area);

        const progressLine = svgElement('polyline', {

            points: coordinates,
            class: 'line'
        });

        svg.append(progressLine);
    }

    // Keep chart labels readable on smaller screens.

    const labelCount = Math.min(
        points.length,
        1 + Math.floor(chartWidth / Math.max(75, digits * 9))
    );

    const labels = new Set([0, points.length - 1]);

    for (let i = 1; i < labelCount - 1; i++) {

        labels.add(
            Math.round(i * (points.length - 1) / (labelCount - 1))
        );
    }

    // Display individual training sessions.

    points.forEach((point, index) => {

        const x = getX(index);

        const y = getY(values[index]);

        const circle = svgElement('circle', {

            cx: x,
            cy: y,
            r: points.length > 30 ? 3 : 5,
            class: 'point'
        });

        const tooltip = svgElement('title');

        tooltip.textContent =
            shortDate(point.date) + ': ' +
            formatKg(values[index]) + ' kg';

        circle.append(tooltip);

        svg.append(circle);

        if (labels.has(index)) {

            const dateLabel = svgElement('text', {

                x: x,
                y: height - 12,
                'text-anchor': 'middle',
                class: 'axis-label'
            });

            dateLabel.textContent = shortDate(point.date);

            const valueLabel = svgElement('text', {

                x: x,
                y: y - 12,
                'text-anchor': 'middle',
                class: 'value-label'
            });

            valueLabel.textContent = formatKg(values[index]);

            svg.append(dateLabel, valueLabel);
        }
    });

    container.replaceChildren(svg);
}