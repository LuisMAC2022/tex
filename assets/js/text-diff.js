(function (T) {
  "use strict";

  function textLines(text) {
    if (!text) return [];
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    if (lines.at(-1) === "") lines.pop();
    return lines;
  }

  // Encuentra el punto medio de un camino mínimo recorriendo las diagonales
  // desde ambos extremos. Solo se guardan los dos frentes de Myers.
  function middleSnake(a, b, a0, a1, b0, b1) {
    const n = a1 - a0, m = b1 - b0, delta = n - m;
    const odd = delta % 2 !== 0;
    const depth = Math.ceil((n + m) / 2), origin = depth + 1;
    const forward = new Int32Array(depth * 2 + 3).fill(-1);
    const reverse = new Int32Array(forward.length).fill(-1);
    forward[origin + 1] = reverse[origin + 1] = 0;
    let fStart = 0, fEnd = 0, rStart = 0, rEnd = 0;
    for (let d = 0; d < depth; d++) {
      for (let diagonal = -d + fStart; diagonal <= d - fEnd; diagonal += 2) {
        const k = origin + diagonal;
        let x = diagonal === -d || (diagonal !== d && forward[k - 1] < forward[k + 1])
          ? forward[k + 1] : forward[k - 1] + 1;
        let y = x - diagonal;
        while (x < n && y < m && a[a0 + x] === b[b0 + y]) { x++; y++; }
        forward[k] = x;
        if (x > n) fEnd += 2;
        else if (y > m) fStart += 2;
        else if (odd) {
          const opposite = origin + delta - diagonal;
          if (opposite >= 0 && opposite < reverse.length && reverse[opposite] >= 0 && x + reverse[opposite] >= n) {
            return [a0 + x, b0 + y];
          }
        }
      }
      for (let diagonal = -d + rStart; diagonal <= d - rEnd; diagonal += 2) {
        const k = origin + diagonal;
        let x = diagonal === -d || (diagonal !== d && reverse[k - 1] < reverse[k + 1])
          ? reverse[k + 1] : reverse[k - 1] + 1;
        let y = x - diagonal;
        while (x < n && y < m && a[a1 - x - 1] === b[b1 - y - 1]) { x++; y++; }
        reverse[k] = x;
        if (x > n) rEnd += 2;
        else if (y > m) rStart += 2;
        else if (!odd) {
          const opposite = origin + delta - diagonal;
          if (opposite >= 0 && opposite < forward.length && forward[opposite] >= 0 && x + forward[opposite] >= n) {
            const fx = forward[opposite];
            return [a0 + fx, b0 + fx - (opposite - origin)];
          }
        }
      }
    }
    return null;
  }

  function diffTextLines(before, after) {
    const a = textLines(before), b = textLines(after), lines = [];
    let oldLine = 1, newLine = 1;
    const emit = (kind, text) => {
      lines.push({ kind, text, oldLine, newLine });
      if (kind !== "added") oldLine++;
      if (kind !== "removed") newLine++;
    };
    const length = Math.max(a.length, b.length);
    const shared = length > 2000 ? new Set(a) : null;
    if (shared && !b.some(line => shared.has(line))) {
      a.forEach(line => emit("removed", line));
      b.forEach(line => emit("added", line));
      return lines;
    }

    const pending = [[0, a.length, 0, b.length]];
    while (pending.length) {
      let [a0, a1, b0, b1, unchanged] = pending.pop();
      if (unchanged) {
        for (let i = a0; i < a1; i++) emit("same", a[i]);
        continue;
      }
      while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) {
        emit("same", a[a0++]);
        b0++;
      }
      const end = a1;
      while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) { a1--; b1--; }
      if (a1 < end) pending.push([a1, end, 0, 0, true]);
      const split = a0 < a1 && b0 < b1 ? middleSnake(a, b, a0, a1, b0, b1) : null;
      if (split && !(split[0] === a0 && split[1] === b0) && !(split[0] === a1 && split[1] === b1)) {
        const [ax, bx] = split;
        pending.push([ax, a1, bx, b1], [a0, ax, b0, bx]);
      } else {
        for (let i = a0; i < a1; i++) emit("removed", a[i]);
        for (let i = b0; i < b1; i++) emit("added", b[i]);
      }
    }
    return lines;
  }

  function diffLineGroups(lines, locations = [], context = 3) {
    const changes = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].kind === "same") continue;
      const key = locations[i] ?? null, last = changes.at(-1);
      if (last && last.key === key && i <= last.to + 2 * context + 1) last.to = i;
      else changes.push({ key, from: i, to: i });
    }
    return changes.map(({ key, from, to }) => {
      const slice = [];
      for (let i = from - 1; i >= Math.max(0, from - context) && lines[i].kind === "same"; i--) slice.unshift(lines[i]);
      for (let i = from; i <= to; i++) slice.push(lines[i]);
      for (let i = to + 1; i <= Math.min(lines.length - 1, to + context) && lines[i].kind === "same"; i++) slice.push(lines[i]);
      return { key, oldLine: slice[0].oldLine, newLine: slice[0].newLine, lines: slice };
    });
  }

  Object.assign(T, { diffTextLines, diffLineGroups });
})(globalThis.TexNotes);
