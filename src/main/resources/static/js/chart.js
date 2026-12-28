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

export function renderLineChart(container, points) {

    container.replaceChildren();

    if (!points || points.length === 0) {
        return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = 280;

    const padding = {
        top: 30,
        right: 35,
        bottom: 40,
        left: 55
    };

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const weights = points.map(point => point.topWeightKg);

    const minWeight = Math.max(0, Math.min(...weights) - 5);
    const maxWeight = Math.max(...weights) + 5;

    const svg = svgElement('svg', {
        viewBox: `0 0 ${width} ${height}`,
        width: '100%',
        height: height
    });

    function getX(index) {

        if (points.length === 1) {
            return padding.left + chartWidth / 2;
        }

        return padding.left +
            (index / (points.length - 1)) * chartWidth;
    }

    function getY(weight) {
        return padding.top +
            ((maxWeight - weight) / (maxWeight - minWeight))
            * chartHeight;
    }

    // Horizontal grid lines

    for (let i = 0; i <= 5; i++) {

        const weight = minWeight +
            ((maxWeight - minWeight) / 5) * i;

        const y = getY(weight);

        const line = svgElement('line', {
            x1: padding.left,
            x2: width - padding.right,
            y1: y,
            y2: y,
            class: 'grid-line'
        });

        const label = svgElement('text', {
            x: padding.left - 10,
            y: y + 4,
            'text-anchor': 'end',
            class: 'axis-label'
        });

        label.textContent = Math.round(weight * 10) / 10;

        svg.append(line, label);
    }

    // Chart coordinates

    const coordinates = points.map((point, index) => {
        return {
            x: getX(index),
            y: getY(point.topWeightKg)
        };
    });

    const linePoints = coordinates
        .map(point => `${point.x},${point.y}`)
        .join(' ');

    // Highlighted area

    if (points.length > 1) {

        const bottom = height - padding.bottom;
        const first = coordinates[0];
        const last = coordinates[coordinates.length - 1];

        const area = svgElement('polygon', {
            points: `${first.x},${bottom} ${linePoints} ${last.x},${bottom}`,
            class: 'area'
        });

        svg.append(area);
    }

    // Progress line

    const progressLine = svgElement('polyline', {
        points: linePoints,
        class: 'line'
    });

    svg.append(progressLine);

    // Data points and labels

    const maxLabels = Math.max(2, Math.floor(chartWidth / 80));
    const labelInterval = Math.ceil(points.length / maxLabels);

    points.forEach((point, index) => {

        const x = getX(index);
        const y = getY(point.topWeightKg);

        const circle = svgElement('circle', {
            cx: x,
            cy: y,
            r: 5,
            class: 'point'
        });

        const tooltip = svgElement('title');

        tooltip.textContent =
            `${shortDate(point.date)}: ${point.topWeightKg} kg`;

        circle.append(tooltip);
        svg.append(circle);

        const showLabel =
            index % labelInterval === 0 ||
            index === points.length - 1;

        if (showLabel) {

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

            valueLabel.textContent = point.topWeightKg;

            svg.append(dateLabel, valueLabel);
        }
    });

    container.append(svg);
}