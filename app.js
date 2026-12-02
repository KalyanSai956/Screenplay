"use strict";

const example = `INT. TRAIN STATION - NIGHT

A departure board clicks as it goes dark. Mira sets two paper cups on an empty bench.

MIRA
(to the empty seat)
I got you the usual.

A train bell sounds beyond the platform.

CUT TO:

EXT. TRAIN STATION - NIGHT

A light moves through the rain.`;

const storageKey = "screenplay-writer.draft.v1";
const themeKey = "screenplay-writer.theme";
const fields = {
  title: document.querySelector("#draft-title"),
  writer: document.querySelector("#draft-writer"),
  contact: document.querySelector("#draft-contact"),
  script: document.querySelector("#script"),
};
const blankDraft = { title: "", writer: "", contact: "", script: "" };
const workspace = document.querySelector("#workspace");
const screenplay = document.querySelector("#screenplay");
const previewState = document.querySelector("#preview-state");
const saveStatus = document.querySelector("#save-status");
const themeButton = document.querySelector("#theme-button");
const downloadButton = document.querySelector("#download-button");
const printButton = document.querySelector("#print-button");
const importFile = document.querySelector("#import-file");
const viewButtons = document.querySelectorAll(".view-switch button");
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.setAttribute("aria-pressed", dark);
}

try {
  setTheme(localStorage.getItem(themeKey) === "dark");
} catch {
  // The theme can still be changed when browser storage is unavailable.
}

themeButton.addEventListener("click", () => {
  const dark = themeButton.getAttribute("aria-pressed") !== "true";
  setTheme(dark);
  try {
    localStorage.setItem(themeKey, dark ? "dark" : "light");
  } catch {
    // Keep the selected theme for the current page.
  }
});

function readFields() {
  return Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
}

function fillFields(draft) {
  for (const [name, field] of Object.entries(fields)) {
    field.value = typeof draft[name] === "string" ? draft[name] : "";
  }
}

function setStatus(message, error = false) {
  saveStatus.textContent = message;
  saveStatus.dataset.error = error;
}

function savedMessage(date) {
  const day = date.toDateString() === new Date().toDateString()
    ? ""
    : `${date.toLocaleDateString()} at `;
  return `Saved in this browser · ${day}${timeFormat.format(date)}`;
}

function restoreDraft() {
  try {
    const record = JSON.parse(localStorage.getItem(storageKey));
    if (!record?.draft) return;
    fillFields(record.draft);
    const date = new Date(record.savedAt);
    if (Number.isFinite(date.getTime())) setStatus(savedMessage(date));
  } catch {
    setStatus("Could not load the saved draft from this browser.", true);
  }
}

function saveDraft(draft) {
  try {
    const date = new Date();
    localStorage.setItem(storageKey, JSON.stringify({ draft, savedAt: date.toISOString() }));
    setStatus(savedMessage(date));
  } catch {
    setStatus("Autosave unavailable. Download an editable draft to keep your work.", true);
  }
}

function updateDraft() {
  const draft = readFields();
  saveDraft(draft);
  render(draft);
}

function hasDraft(draft) {
  return Object.values(draft).some(value => value.length > 0);
}

const scenePrefix = /^(?:INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\s*\/\s*E\.?|INT\.|EXT\.|EST\.)(?:\s|$)/i;

function isUppercase(value) {
  return value === value.toUpperCase() && value !== value.toLowerCase();
}

function formatLine(line, standalone = false) {
  if (/^\.[^.\s]/.test(line)) return ["scene", line.slice(1)];
  if (scenePrefix.test(line)) return ["scene", line.toUpperCase()];
  if (/^>.*<$/.test(line)) return ["centered", line.slice(1, -1).trim()];
  if (/^>\s*\S/.test(line)) return ["transition", line.slice(1).trimStart()];
  if (standalone && isUppercase(line) && /\bTO:$/.test(line)) return ["transition", line];
  return null;
}

function isCharacter(line, nextLine) {
  return /^@\s*\S/.test(line)
    || (isUppercase(line) && !line.startsWith("(") && nextLine && !formatLine(nextLine));
}

function element(tag, className, value = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function renderScript(script) {
  const body = element("article", "script-body");
  body.setAttribute("aria-label", "Screenplay");
  const lines = script.split("\n");
  let speech = null;
  let paragraph = null;
  let paragraphLines = [];
  let atBlockStart = true;

  function flushParagraph() {
    if (paragraph) paragraph.textContent = paragraphLines.join("\n");
    paragraph = null;
    paragraphLines = [];
  }

  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      speech = null;
      atBlockStart = true;
      continue;
    }

    const nextLine = lines[index + 1]?.trim();
    const formatted = formatLine(line, atBlockStart && !nextLine);
    if (formatted) {
      flushParagraph();
      speech = null;
      body.append(element("p", ...formatted));
      atBlockStart = true;
      continue;
    }

    if (!speech && atBlockStart && isCharacter(line, nextLine)) {
      speech = element("div", "speech");
      speech.append(element("p", "character", line.replace(/^@\s*/, "")));
      body.append(speech);
    } else if (speech && /^\(.*\)$/.test(line)) {
      flushParagraph();
      speech.append(element("p", "parenthetical", line));
    } else {
      if (!paragraph) {
        paragraph = element("p", speech ? "dialogue" : "action");
        (speech || body).append(paragraph);
      }
      paragraphLines.push(speech ? raw : raw.replace(/^\s*!/, ""));
    }
    atBlockStart = false;
  }
  flushParagraph();
  return body;
}

function renderTitle(draft) {
  const cover = element("section", "title-page");
  cover.setAttribute("aria-label", "Title page");
  const center = element("div", "title-center");
  if (draft.title.trim()) center.append(element("p", "title-text", draft.title));
  if (draft.writer.trim()) center.append(element("p", "title-byline", `Written by\n${draft.writer}`));
  cover.append(center);
  if (draft.contact.trim()) cover.append(element("p", "title-contact", draft.contact));
  return cover;
}

function render(draft) {
  const showExample = !hasDraft(draft);
  const hasTitle = [draft.title, draft.writer, draft.contact].some(value => value.trim());
  const hasScript = Boolean(draft.script.trim());
  screenplay.replaceChildren();
  screenplay.dataset.example = showExample;
  previewState.textContent = showExample ? "Example screenplay" : "Live preview";
  downloadButton.disabled = !hasDraft(draft);
  printButton.disabled = !hasTitle && !hasScript;

  if (hasTitle) screenplay.append(renderTitle(draft));
  if (showExample || hasScript) screenplay.append(renderScript(showExample ? example : draft.script));
  if (!showExample && !hasTitle && !hasScript) {
    screenplay.append(element("p", "preview-empty", "Write a scene to see it here."));
  }
}

const metadataNames = new Map([
  ["title", "title"], ["author", "writer"], ["authors", "writer"],
  ["writer", "writer"], ["contact", "contact"],
]);
const titlePageKeys = new Set([...metadataNames.keys(), "credit", "source", "draft date", "date", "copyright", "notes"]);
const headerLine = /^([\p{L}][\p{L}\p{N} _-]*):[ \t]?(.*)$/u;

function beginsWithTitlePage(text) {
  const firstKey = headerLine.exec(text.split("\n", 1)[0])?.[1];
  return firstKey && titlePageKeys.has(firstKey.toLowerCase());
}

function encodeDraft(draft) {
  const header = [];
  for (const [label, value] of [["Title", draft.title], ["Author", draft.writer], ["Contact", draft.contact]]) {
    if (value === "") continue;
    if (value.includes("\n")) {
      header.push(`${label}:\n${value.split("\n").map(line => `    ${line}`).join("\n")}`);
    } else {
      header.push(`${label}: ${value}`);
    }
  }

  if (!header.length && beginsWithTitlePage(draft.script)) header.push("Title:");
  return header.length ? `${header.join("\n")}\n\n${draft.script}` : draft.script;
}

function decodeDraft(text) {
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const draft = { ...blankDraft, script: source };
  if (!beginsWithTitlePage(source)) return draft;

  const lines = source.split("\n");
  let field = null;
  let values = [];
  let index = 0;

  function commitField() {
    if (field) draft[field] = values.join("\n");
  }

  for (; index < lines.length; index++) {
    const line = lines[index];
    const match = headerLine.exec(line);
    if (match) {
      commitField();
      field = metadataNames.get(match[1].toLowerCase());
      values = match[2] ? [match[2]] : [];
    } else {
      const indent = /^(?: {4}| {3}|\t)/.exec(line);
      if (!indent) break;
      values.push(line.slice(indent[0].length));
    }
  }

  if (index < lines.length && lines[index].trim()) return { ...blankDraft, script: source };
  commitField();
  draft.script = lines.slice(index + 1).join("\n");
  return draft;
}

function downloadDraft() {
  const draft = readFields();
  const file = new Blob([encodeDraft(draft)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const name = draft.title.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").slice(0, 100) || "screenplay";
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.fountain`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importDraft() {
  const file = importFile.files[0];
  importFile.value = "";
  if (!file) return;

  let draft;
  try {
    const bytes = await file.arrayBuffer();
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.includes("\0")) throw new Error("Draft contains binary data");
    draft = decodeDraft(text);
  } catch {
    setStatus("Could not read that draft. Choose a UTF-8 .fountain or .txt file.", true);
    return;
  }

  if (hasDraft(readFields()) && !window.confirm("Replace the current draft and its title page with the imported file?")) return;
  fillFields(draft);
  if (draft.title || draft.writer || draft.contact) document.querySelector("#title-details").open = true;
  updateDraft();
}

for (const field of Object.values(fields)) field.addEventListener("input", updateDraft);
for (const button of viewButtons) {
  button.addEventListener("click", () => {
    workspace.dataset.view = button.dataset.view;
    for (const item of viewButtons) item.setAttribute("aria-pressed", item === button);
  });
}

document.querySelector("#example-button").addEventListener("click", () => {
  if (fields.script.value && !window.confirm("Replace the screenplay text with the example?")) return;
  fields.script.value = example;
  updateDraft();
  fields.script.focus();
});
document.querySelector("#import-button").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", importDraft);
downloadButton.addEventListener("click", downloadDraft);
printButton.addEventListener("click", () => window.print());
document.querySelector("#syntax-example").textContent = example;

restoreDraft();
render(readFields());
