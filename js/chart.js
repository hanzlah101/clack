const SVG_NS = "http://www.w3.org/2000/svg";
const CHART_HEIGHT = 220;
const CHART_PADDING = { top: 16, right: 16, bottom: 28, left: 40 };
const CHART_STEPS = [10, 20, 25, 50, 100, 200];
const MAX_GRID_LINES = 5;

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);

  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }

  return element;
}

function chartScale(max) {
  const step = CHART_STEPS.find((value) => max / value <= MAX_GRID_LINES) ?? CHART_STEPS.at(-1);
  const top = Math.max(step, Math.ceil(max / step) * step);

  return { step, top };
}

function tickAnchor(value, first, last) {
  if (first === last) return "middle";
  if (value === first) return "start";
  if (value === last) return "end";
  return "middle";
}

function drawLineChart(container, { xs, series, ticks, describe, label }) {
  const width = container.clientWidth;
  if (width === 0) return;

  const plotWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const first = xs[0];
  const last = xs.at(-1);
  const { step, top } = chartScale(Math.max(1, ...series.flatMap((line) => line.values)));

  function x(value) {
    if (first === last) return CHART_PADDING.left + plotWidth / 2;
    return CHART_PADDING.left + ((value - first) / (last - first)) * plotWidth;
  }

  function y(value) {
    return CHART_PADDING.top + plotHeight - (value / top) * plotHeight;
  }

  const root = svgElement("svg", {
    viewBox: `0 0 ${width} ${CHART_HEIGHT}`,
    height: CHART_HEIGHT,
    role: "img",
    "aria-label": label,
  });

  // Grid and axes

  for (let value = 0; value <= top; value += step) {
    const text = svgElement("text", {
      class: "chart-axis",
      x: CHART_PADDING.left - 10,
      y: y(value) + 4,
      "text-anchor": "end",
    });
    text.textContent = value;

    root.append(
      svgElement("line", {
        class: value === 0 ? "chart-grid is-base" : "chart-grid",
        x1: CHART_PADDING.left,
        x2: width - CHART_PADDING.right,
        y1: y(value),
        y2: y(value),
      }),
      text,
    );
  }

  for (const tick of ticks) {
    const text = svgElement("text", {
      class: "chart-axis",
      x: x(tick.value),
      y: CHART_HEIGHT - 6,
      "text-anchor": tickAnchor(tick.value, first, last),
    });
    text.textContent = tick.label;
    root.append(text);
  }

  // Lines

  for (const line of [...series].reverse()) {
    const points = line.values.map((value, i) => `${x(xs[i])},${y(value)}`);
    root.append(svgElement("path", { class: `chart-line ${line.className}`, d: `M${points.join("L")}` }));
  }

  root.append(
    svgElement("circle", {
      class: `chart-point ${series[0].className}`,
      cx: x(last),
      cy: y(series[0].values.at(-1)),
      r: 4,
    }),
  );

  // Hover

  const crosshair = svgElement("line", {
    class: "chart-crosshair",
    y1: CHART_PADDING.top,
    y2: CHART_PADDING.top + plotHeight,
    visibility: "hidden",
  });
  const markers = series.map((line) =>
    svgElement("circle", { class: `chart-point ${line.className}`, r: 5, visibility: "hidden" }),
  );
  const hitArea = svgElement("rect", {
    x: CHART_PADDING.left - 8,
    y: 0,
    width: plotWidth + 16,
    height: CHART_HEIGHT,
    fill: "transparent",
  });

  root.append(crosshair, ...markers, hitArea);

  let tooltip = container.querySelector(".chart-tooltip");

  if (!tooltip) {
    tooltip = document.createElement("p");
    tooltip.className = "chart-tooltip";
    tooltip.hidden = true;
    container.append(tooltip);
  }

  function nearestIndex(pointerX) {
    let nearest = 0;

    for (let i = 1; i < xs.length; i++) {
      if (Math.abs(x(xs[i]) - pointerX) < Math.abs(x(xs[nearest]) - pointerX)) nearest = i;
    }

    return nearest;
  }

  function showPoint(event) {
    const bounds = root.getBoundingClientRect();
    const i = nearestIndex(event.clientX - bounds.left);
    const pointX = x(xs[i]);

    crosshair.setAttribute("x1", pointX);
    crosshair.setAttribute("x2", pointX);
    crosshair.setAttribute("visibility", "visible");

    series.forEach((line, s) => {
      markers[s].setAttribute("cx", pointX);
      markers[s].setAttribute("cy", y(line.values[i]));
      markers[s].setAttribute("visibility", "visible");
    });

    tooltip.textContent = describe(i);
    tooltip.hidden = false;

    const highest = Math.max(...series.map((line) => line.values[i]));
    const left = Math.min(Math.max(pointX - tooltip.offsetWidth / 2, 0), width - tooltip.offsetWidth);
    const topEdge = Math.max(0, y(highest) - tooltip.offsetHeight - 12);

    tooltip.style.transform = `translate(${left}px, ${topEdge}px)`;
  }

  function hidePoint() {
    crosshair.setAttribute("visibility", "hidden");
    markers.forEach((marker) => marker.setAttribute("visibility", "hidden"));
    tooltip.hidden = true;
  }

  hitArea.addEventListener("pointermove", showPoint);
  hitArea.addEventListener("pointerdown", showPoint);
  hitArea.addEventListener("pointerleave", hidePoint);

  container.querySelector("svg")?.remove();
  container.prepend(root);
}

function watchChart(container, draw) {
  let lastWidth = 0;

  const observer = new ResizeObserver(() => {
    if (container.clientWidth === lastWidth) return;

    lastWidth = container.clientWidth;
    draw();
  });

  observer.observe(container);
}
