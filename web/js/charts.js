/* ==========================================================================
   FixFlow Lightweight Zero-Dependency SVG Chart Renderer
   ========================================================================== */

(function (global) {
  "use strict";

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * Renders a responsive SVG Donut/Pie chart with clear percentage/count labels.
   * items: Array<{ label: string, value: number, color: string }>
   */
  function renderPieChartSvg(items) {
    const active = items.filter((d) => d.value > 0);
    const total = active.reduce((sum, d) => sum + d.value, 0);

    if (total === 0) {
      return '<div class="text-muted" style="padding:48px 16px;">No ticket records available to chart.</div>';
    }

    const size = 250;
    const cx = size / 2;
    const cy = size / 2;
    const r = 84;
    const innerR = 44;

    let svg = `<svg viewBox="0 0 ${size} ${size}" width="240" height="240" role="img" aria-label="Distribution Chart">`;

    if (active.length === 1) {
      const only = active[0];
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${only.color}" />`;
      svg += `<circle cx="${cx}" cy="${cy}" r="${innerR}" fill="var(--bg-surface)" />`;
    } else {
      let startAngle = -Math.PI / 2;
      active.forEach((slice) => {
        const angle = (slice.value / total) * Math.PI * 2;
        const endAngle = startAngle + angle;
        const largeArc = angle > Math.PI ? 1 : 0;

        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);

        const ix1 = cx + innerR * Math.cos(endAngle);
        const iy1 = cy + innerR * Math.sin(endAngle);
        const ix2 = cx + innerR * Math.cos(startAngle);
        const iy2 = cy + innerR * Math.sin(startAngle);

        const d = [
          `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
          `A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
          `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
          `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
          "Z"
        ].join(" ");

        svg += `<path d="${d}" fill="${slice.color}" stroke="var(--bg-surface)" stroke-width="2"><title>${escapeXml(slice.label)}: ${slice.value}</title></path>`;

        const mid = startAngle + angle / 2;
        const labelR = (r + innerR) / 2;
        const lx = cx + labelR * Math.cos(mid);
        const ly = cy + labelR * Math.sin(mid);
        if (slice.value / total >= 0.08) {
          svg += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">${slice.value}</text>`;
        }

        startAngle = endAngle;
      });
    }

    svg += `<text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="var(--text-primary)" font-size="18" font-weight="800">${total}</text>`;
    svg += `<text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="700">TOTAL</text>`;
    svg += "</svg>";
    return svg;
  }

  /**
   * Renders a clean SVG Bar Chart for technician workload.
   * entries: Array<[label, count]>
   */
  function renderBarChartSvg(entries) {
    if (!entries.length) {
      return '<div class="text-muted" style="padding:36px 16px;">No technician workload records available.</div>';
    }

    const width = 760;
    const height = 250;
    const padLeft = 48;
    const padRight = 24;
    const padTop = 20;
    const padBottom = 48;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(1, ...entries.map((e) => e[1]));
    const steps = Math.min(5, maxVal);

    let svg = `<svg viewBox="0 0 ${width} ${height}" style="width:100%;max-width:820px;height:auto;" role="img" aria-label="Technician Workload Bar Chart">`;

    // Horizontal grid lines & Y axis ticks
    for (let i = 0; i <= steps; i++) {
      const val = Math.round((maxVal / steps) * i);
      const y = padTop + plotH - (val / maxVal) * plotH;
      svg += `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1" />`;
      svg += `<text x="${padLeft - 10}" y="${y + 4}" text-anchor="end" fill="var(--chart-axis)" font-size="11" font-weight="600">${val}</text>`;
    }

    // Axes
    svg += `<line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}" stroke="var(--border-strong)" stroke-width="1.5" />`;
    svg += `<line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}" stroke="var(--border-strong)" stroke-width="1.5" />`;

    const slotW = plotW / entries.length;
    const barW = Math.min(72, slotW * 0.52);

    entries.forEach(([name, count], idx) => {
      const barH = (count / maxVal) * plotH;
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + plotH - barH;
      const fill = name === "Unassigned" ? "#64748b" : "#0284c7";

      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="6" fill="${fill}"><title>${escapeXml(name)}: ${count} tickets</title></rect>`;
      svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="800">${count}</text>`;
      svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${padTop + plotH + 20}" text-anchor="middle" fill="var(--chart-axis)" font-size="12" font-weight="700">${escapeXml(name)}</text>`;
    });

    svg += "</svg>";
    return svg;
  }

  global.FixFlowCharts = {
    renderPieChartSvg,
    renderBarChartSvg
  };
})(window);
