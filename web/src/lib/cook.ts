import { read, save } from "./local";
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const { id } = document.querySelector<HTMLElement>(".hero")!.dataset;
const pasta = id === "creamy-guanciale-tagliatelle";
const lasagna = id === "beef-pork-lasagna-ricotta";
const cake = id === "napoleon-with-cranberries";
const source = el("source");
const prep = el("prep");
const method = el("method-panel");
const dialog = document.querySelector("dialog")!;
const start = button("start");
const note = document.querySelector("textarea")!;
note.value = read("note:" + id);
note.oninput = () => save("note:" + id, note.value);
el("review").hidden = !read("made:" + id);

// Enhance the rendered Markdown. With scripting off the article stays readable.
source.querySelector("h1")?.remove();
for (const h of source.querySelectorAll("h2")) {
  const group = document.createElement("details");
  const label = document.createElement("summary");
  label.textContent = h.textContent;
  group.append(label);
  while (h.nextElementSibling && h.nextElementSibling.tagName !== "H2")
    group.append(h.nextElementSibling);
  switch (h.id) {
    case "intended-result":
      h.remove();
      break;
    case "reliability-note":
      group.open = true;
      document.querySelector(".notice")?.after(group);
      h.remove();
      break;
    case "ingredients":
      label.remove();
      prep.prepend(h);
      prep.append(...group.children);
      break;
    case "method":
      label.remove();
      method.append(h, ...group.children);
      break;
    case "equipment":
      prep.append(group);
      h.remove();
      break;
    default:
      group.dataset.section = h.id;
      h.replaceWith(group);
  }
}
const rows = [...prep.querySelectorAll("tbody tr")];
rows.forEach((row, i) => {
  const [name, amount, info] = row.querySelectorAll("td");
  if (!name || !amount) return;
  const check = document.createElement("input");
  check.type = "checkbox";
  check.setAttribute("aria-label", name.textContent);
  const label = document.createElement("label");
  label.append(check, ...name.childNodes);
  name.append(label);
  if (info?.textContent.trim()) {
    const desc = document.createElement("span");
    desc.className = "spec";
    desc.textContent = info.textContent;
    name.append(desc);
  }
  info?.remove();
  amount.dataset.base = amount.textContent;
  check.checked = !!read("prep:" + id + ":" + i);
  check.onchange = () => save("prep:" + id + ":" + i, check.checked ? "1" : "");
});
const steps = [...method.querySelectorAll("ol > li")];
const original = steps.map((s) => s.textContent.trim());
const titles = pasta
  ? [
      "Render the guanciale",
      "Whisk the sauce",
      "Cook the tagliatelle",
      "Coat the ribbons",
      "Finish in the bowl",
      "Serve immediately",
    ]
  : lasagna
    ? [
        "Heat the oven",
        "Soften the aromatics",
        "Brown the meat",
        "Simmer the sauce",
        "Mix the ricotta",
        "Layer the lasagna",
        "Bake covered",
        "Brown the cheese",
        "Rest before slicing",
      ]
    : [];
const headings = steps.map(
  (s, i) =>
    titles[i] ||
    s.querySelector("strong")?.textContent.replace(/\.$/, "") ||
    "",
);
if (start)
  steps.forEach((s, i) => {
    const jump = document.createElement("button");
    jump.textContent = headings[i] || "Step " + (i + 1);
    if (!titles[i]) s.querySelector("strong")?.remove();
    jump.onclick = () => openStep(i);
    s.prepend(jump);
  });
const section = (name: string) =>
  source.querySelector('[data-section="' + name + '"]');
const cues = section("sensory-checkpoints")?.querySelectorAll("li");
const tips = section("chef-tips")?.querySelectorAll("li");
const cueMap: Record<number, number> = pasta
  ? { 0: 0, 2: 1, 4: 3 }
  : lasagna
    ? { 2: 0, 3: 1, 7: 3, 8: 2 }
    : cake
      ? { 0: 0, 4: 1, 6: 2, 8: 3 }
      : {};
const tipMap: Record<number, number> = pasta
  ? { 1: 1, 3: 0, 4: 0, 5: 2 }
  : lasagna
    ? { 4: 0, 6: 1 }
    : {};
const fixes = section("troubleshooting");
if (fixes)
  el("help").append(
    ...Array.from(fixes.children)
      .slice(1)
      .map((n) => n.cloneNode(true)),
  );
else el("help").hidden = true;

// Only enable conversions for a reviewed ingredient set and method.
const scale = el("scale");
const [minus, plus] = scale.querySelectorAll("button");
const amounts = rows.map((row) => row.querySelectorAll("td")[1]);
const scalable =
  pasta &&
  document.querySelector<HTMLElement>(".hero")!.dataset.yield === "3" &&
  amounts.map((a) => a.dataset.base).join("|") ===
    "300 g|100 g|1|3|70 g|0.5 teaspoon|5 g per litre of pasta water|About 150 ml|A little" &&
  original[1]?.includes("the whole egg, three yolks, 70 g");
let portions = scalable ? Number(read("yield:" + id)) || 3 : 3;
let instructions = [...original];
function fraction(n: number, d: number) {
  const rem = n % d;
  const sixths = ["", "⅙", "⅓", "½", "⅔", "⅚"];
  return (Math.floor(n / d) || "") + sixths[(rem * 6) / d];
}
const fixesWithFat = [
  ...document.querySelectorAll<HTMLElement>("#help td, #source td"),
].filter((td) => td.textContent.includes("two tablespoons of fat"));
function update(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 6) n = 3;
  for (const td of fixesWithFat) {
    td.dataset.base ??= td.textContent;
    td.textContent =
      n === 3
        ? td.dataset.base
        : td.dataset.base.replace(
            "two tablespoons",
            fraction(n * 2, 3) + " tbsp",
          );
  }
  portions = n;
  save("yield:" + id, String(n));
  minus.disabled = n <= 1;
  plus.disabled = n >= 6;
  document
    .querySelectorAll(".yield")
    .forEach((t) => (t.textContent = String(n)));
  el("estimate").hidden = n === 3;
  scale.querySelector("span")!.lastChild!.textContent =
    n === 1 ? " portion" : " portions";
  const egg = fraction(n, 3),
    cheese = Math.round((70 * n) / 3) + " g";
  const values = [
    100 * n + " g",
    Math.round((100 * n) / 3) + " g",
    egg,
    String(n),
    cheese,
    fraction(n, 6) + " tsp",
    null,
    "About " + 50 * n + " ml",
  ];
  amounts.forEach(
    (a, i) =>
      (a.textContent =
        n === 3 ? a.dataset.base! : (values[i] ?? a.dataset.base!)),
  );
  const pepper = rows[5].querySelector(".spec")!;
  pepper.textContent =
    n === 3 ? "Increase up to 1 teaspoon to taste" : "Adjust to taste";
  instructions = [...original];
  if (n !== 3) {
    instructions[1] = original[1].replace(
      "the whole egg, three yolks, 70 g",
      egg +
        " beaten whole egg" +
        (n > 3 ? "s" : "") +
        ", " +
        n +
        " extra yolk" +
        (n === 1 ? "" : "s") +
        ", " +
        cheese,
    );
    for (const i of [0, 3])
      instructions[i] = original[i].replace(
        "two tablespoons",
        fraction(n * 2, 3) + " tbsp",
      );
  }
  steps.forEach((s, i) =>
    s.replaceChildren(s.querySelector("button")!, instructions[i]),
  );
}
if (scalable) {
  scale.hidden = false;
  minus.onclick = () => update(portions - 1);
  plus.onclick = () => update(portions + 1);
  update(portions);
}
let current = Number(read("step:" + id)) || 0;
// Keep the full sequence readable even on narrow screens.
const shortLabels = pasta
  ? ["Render", "Whisk", "Boil pasta", "Coat", "Off heat", "Serve"]
  : lasagna
    ? [
        "Preheat",
        "Soften",
        "Brown",
        "Simmer",
        "Ricotta",
        "Layer",
        "Cover",
        "Uncover",
        "Rest",
      ]
    : cake
      ? [
          "Įdaras",
          "Pienas",
          "Tryniai",
          "Sujungti",
          "Tirštinti",
          "Sviestas",
          "Vėsinti",
          "Surinkti",
          "Brandinti",
        ]
      : [];
const outline = headings.map((heading, i) => {
  const jump = document.createElement("button");
  const number = document.createElement("span");
  number.textContent = String(i + 1);
  const title = document.createElement("span");
  title.textContent = heading || "Step " + (i + 1);
  const compact = document.createElement("span");
  compact.textContent = shortLabels[i] || title.textContent;
  const time = original[i].match(/\b(\d+(?:[-–]\d+)?) (minutes|seconds)\b/);
  const hint = document.createElement("small");
  hint.textContent = time
    ? time[1] + (time[2] === "minutes" ? " min" : " sec")
    : pasta && i === 2
      ? "Save water"
      : pasta && i === 4
        ? "Off heat"
        : "";
  jump.append(number, title, compact, hint);
  jump.onclick = () => show(i);
  el("outline").append(jump);
  return jump;
});
const timer = button("timer");
let end = Number(read("end:" + id)) || 0;
let duration = 0;
function tick() {
  const left = Math.ceil((end - Date.now()) / 1000);
  timer.hidden = !end && !duration;
  timer.textContent = end
    ? left > 0
      ? "Stop timer · " +
        Math.floor(left / 60) +
        ":" +
        String(left % 60).padStart(2, "0")
      : "Time’s up · Dismiss"
    : "Start " +
      (duration >= 60 ? duration / 60 + " min" : duration + " sec") +
      " timer";
}
timer.onclick = () => {
  end = end ? 0 : Date.now() + duration * 1000;
  save("end:" + id, String(end));
  tick();
};
let interval: number;
function show(i: number) {
  current = i;
  save("step:" + id, String(i));
  outline.forEach((jump, index) => {
    if (index === i) jump.setAttribute("aria-current", "step");
    else jump.removeAttribute("aria-current");
  });
  el("position").textContent =
    "Step " +
    (i + 1) +
    " of " +
    steps.length +
    (scalable ? " · Serves " + portions : "");
  el("step-title").textContent = headings[i] || "Step " + (i + 1);
  const text = instructions[i];
  const ingredient = pasta
    ? ({ 0: 1, 2: 0 } as Record<number, number>)[i]
    : undefined;
  el("quantity").textContent =
    ingredient === undefined
      ? ""
      : amounts[ingredient].textContent +
        " " +
        rows[ingredient].querySelector("label")!.textContent;
  el("instruction").textContent =
    pasta && i === 4
      ? "Off the heat. " + text
      : cake
        ? text.replace(headings[i] + ".", "").trim()
        : text;
  document.querySelector("blockquote")!.textContent =
    cues?.[cueMap[i]]?.textContent || "";
  const tip = tips?.[tipMap[i]]?.textContent;
  el("why").hidden = !tip;
  el("why").querySelector("p")!.textContent = tip || "";
  const time = text.match(/(\d+)(?:-\d+)? (minutes|seconds)/);
  duration = time ? Number(time[1]) * (time[2] === "minutes" ? 60 : 1) : 0;
  tick();
  button("back").disabled = i === 0;
  if (i < steps.length - 1) {
    button("next").title = "Next step (↓)";
    button("next").setAttribute("aria-keyshortcuts", "ArrowDown");
  } else {
    button("next").removeAttribute("title");
    button("next").removeAttribute("aria-keyshortcuts");
  }
  button("next").textContent =
    i === steps.length - 1 ? "Finish ✓" : "Next step →";
  dialog.querySelectorAll("details").forEach((d) => (d.open = false));
  dialog.querySelector(".scroll")!.scrollTop = 0;
}
let lock: WakeLockSentinel | undefined;
async function awake() {
  if (dialog.open && !document.hidden && (!lock || lock.released)) {
    try {
      lock = await navigator.wakeLock.request("screen");
      if (!dialog.open) lock.release();
    } catch {
      /* Unsupported or low battery */
    }
  }
}
document.addEventListener("visibilitychange", awake);
function openStep(i: number) {
  const list = el("list");
  list.replaceChildren(list.querySelector("summary")!);
  for (const item of prep.querySelectorAll(
    "h3,table,details,#estimate:not([hidden])",
  )) {
    const copy = item.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.querySelectorAll("input").forEach((input) => input.remove());
    list.append(copy);
  }
  show(i);
  dialog.showModal();
  awake();
  interval = window.setInterval(tick, 1000);
}
function resume() {
  if (start)
    start.textContent = read("step:" + id)
      ? "Resume step " + (current + 1) + " →"
      : "Start cooking →";
}
if (start && steps.length) {
  start.hidden = false;
  resume();
  start.onclick = () => openStep(steps[current] ? current : 0);
}
dialog.onclose = () => {
  clearInterval(interval);
  lock?.release();
  resume();
};
button("exit").onclick = () => dialog.close();
dialog.classList.toggle("dark", !!read("dark"));
button("theme").onclick = () =>
  save("dark", dialog.classList.toggle("dark") ? "1" : "");
document.addEventListener("keydown", (event) => {
  if (
    !dialog.open ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    (event.key !== "ArrowUp" && event.key !== "ArrowDown")
  )
    return;
  if (
    event.target instanceof HTMLElement &&
    (event.target.isContentEditable ||
      event.target.closest("input, textarea, select"))
  )
    return;

  event.preventDefault();
  if (event.repeat) return;
  const target = current + (event.key === "ArrowDown" ? 1 : -1);
  if (!steps[target]) return;
  show(target);
  if (el("outline").contains(document.activeElement)) outline[target].focus();
});
button("back").title = "Previous step (↑)";
button("back").setAttribute("aria-keyshortcuts", "ArrowUp");
button("back").onclick = () => show(current - 1);
button("next").onclick = () => {
  if (current < steps.length - 1) return show(current + 1);
  save("made:" + id, String(Date.now()));
  save("step:" + id, "");
  current = 0;
  end = 0;
  save("end:" + id, "");
  prep
    .querySelectorAll("input:checked")
    .forEach((input) => (input as HTMLInputElement).click());
  dialog.close();
  el("review").hidden = false;
  el("review").scrollIntoView();
};
