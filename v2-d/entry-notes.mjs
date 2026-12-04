export const noteLimit = 4000;

const escape = text => text.replace(/[&<>"']/g, character =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);

function formatLine(line) {
  return escape(line).replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, (_, bold, italic) =>
    bold !== undefined ? "<strong>" + bold + "</strong>" : "<em>" + italic + "</em>");
}

export function renderEntryNote(note) {
  return (note || "").split(/\r?\n/).map(line => {
    const bullet = /^\s*-\s+(.+)$/.exec(line);
    return bullet ? '<span class="note-line note-bullet">• ' + formatLine(bullet[1]) + '</span>' :
      '<span class="note-line">' + (formatLine(line) || "<br>") + "</span>";
  }).join("");
}

export function formatNoteSelection(value, start, end, format) {
  if (format === "bullets") {
    const firstLine = start === 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
    const lastLineBreak = value.indexOf("\n", end === start ? end : end - 1);
    const lastLine = lastLineBreak < 0 ? value.length : lastLineBreak;
    const selection = value.slice(firstLine, lastLine);
    const lines = selection.split("\n");
    const remove = lines.every(line => line.startsWith("- "));
    const replacement = lines.map(line => remove ? line.slice(2) : line.startsWith("- ") ? line : "- " + line).join("\n");
    return { value: value.slice(0, firstLine) + replacement + value.slice(lastLine), start: firstLine, end: firstLine + replacement.length };
  }
  const marker = format === "bold" ? "**" : "*";
  const selected = value.slice(start, end);
  if (selected && start >= marker.length && value.slice(start - marker.length, start) === marker &&
      value.slice(end, end + marker.length) === marker) {
    const selectionStart = start - marker.length;
    return { value: value.slice(0, selectionStart) + selected + value.slice(end + marker.length),
      start: selectionStart, end: selectionStart + selected.length };
  }
  const text = selected || (format === "bold" ? "bold text" : "italic text");
  return { value: value.slice(0, start) + marker + text + marker + value.slice(end),
    start: start + marker.length, end: start + marker.length + text.length };
}
