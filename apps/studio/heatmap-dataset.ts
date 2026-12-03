export function generateHeatmapDataset(rowCount = 125, columnCount = 200, phase = 0) {
  const rows = [];
  for (let r = 0; r < rowCount; r++) {
    const data = [];
    for (let c = 0; c < columnCount; c++) {
      const dx = (c / columnCount - 0.5) * 4;
      const dy = (r / rowCount - 0.5) * 4;
      const wave = Math.sin(dx * 2.2 + phase) * Math.cos(dy * 2.2 + phase) * 35;
      const peak = Math.exp(-(dx * dx + dy * dy) * 0.7) * 65;
      data.push({ x: `C${c}`, y: Math.round((50 + wave + peak) * 10) / 10 });
    }
    rows.push({ id: `R${r}`, data });
  }
  return rows;
}
