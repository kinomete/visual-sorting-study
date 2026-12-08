// ============================================================
// Free sorting task: welcome, sorting, verbalization, questionnaire, saving.
// Settings are in config.js.
// ============================================================

(function () {
  "use strict";

  const DATAPIPE_URL = "https://pipe.jspsych.org/api/";
  const app = document.getElementById("app");

  const state = {
    participantId: randomId(10),
    set: null,
    conditionSource: null,
    startedAt: null,
    sortStartedAt: null,
    sortValidatedAt: null,
    finishedAt: null,
    order: [],          // indices of CONFIG.BOTTLES in the order shown to this participant
    unsorted: [],       // indices not yet placed in a group
    groups: [],         // array of arrays of indices
    descriptions: [],   // one text per group, same order as groups
    answers: {},
    selected: null,     // index of the bottle selected by click
    inProgress: false
  };

  // ---------- utilities ----------

  function randomId(n) {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let out = "";
    const values = new Uint32Array(n);
    crypto.getRandomValues(values);
    for (let i = 0; i < n; i++) out += chars[values[i] % chars.length];
    return out;
  }

  function shuffle(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const r = new Uint32Array(1);
      crypto.getRandomValues(r);
      const j = r[0] % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v);
      }
    }
    (children || []).forEach((c) => node.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
    return node;
  }

  function imgSrc(index) {
    return "images/" + state.set + "/" + CONFIG.BOTTLES[index].file;
  }

  function screen(children) {
    app.innerHTML = "";
    children.forEach((c) => app.appendChild(c));
    window.scrollTo(0, 0);
  }

  function csvCell(value) {
    const s = value === undefined || value === null ? "" : String(value);
    return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  // ---------- condition (Branded or Blinded) ----------

  async function assignSet() {
    const urlSet = new URLSearchParams(window.location.search).get("set");
    if (urlSet && CONFIG.SETS.includes(urlSet)) {
      state.set = urlSet;
      state.conditionSource = "url";
      return;
    }
    if (CONFIG.DATAPIPE_ID) {
      try {
        const response = await fetch(DATAPIPE_URL + "condition/", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "*/*" },
          body: JSON.stringify({ experimentID: CONFIG.DATAPIPE_ID })
        });
        const body = await response.json();
        const n = typeof body === "number" ? body : Number(body.condition);
        if (Number.isInteger(n)) {
          state.set = CONFIG.SETS[n % CONFIG.SETS.length];
          state.conditionSource = "datapipe";
          return;
        }
      } catch (e) { /* falls back to random assignment below */ }
    }
    state.set = CONFIG.SETS[Math.floor(Math.random() * CONFIG.SETS.length)];
    state.conditionSource = "random";
  }

  // ---------- 1. welcome ----------

  function showWelcome() {
    screen([
      el("section", { class: "card text" }, [
        el("h1", { text: "Visual perception of perfume bottles" }),
        el("p", { text: "Thank you for taking part in this study on the visual perception of women's perfume bottles. The study takes approximately 10 to 15 minutes. There are no right or wrong answers and only your spontaneous visual impression matters. All responses are anonymous." }),
        el("p", { class: "note", text: "Please use a laptop or desktop computer and keep this window open until the end." }),
        el("button", { type: "button", class: "primary", id: "start", text: "Start", onclick: startStudy })
      ])
    ]);
  }

  async function startStudy() {
    const button = document.getElementById("start");
    button.disabled = true;
    button.textContent = "Loading…";
    await assignSet();
    state.startedAt = new Date();
    state.inProgress = true;
    state.order = shuffle(CONFIG.BOTTLES.map((_, i) => i));
    state.unsorted = state.order.slice();
    // preload the photos so that the sorting screen appears complete
    await Promise.all(state.order.map((i) => new Promise((resolve) => {
      const img = new Image();
      img.onload = img.onerror = resolve;
      img.src = imgSrc(i);
    })));
    showSortInstructions();
  }

  // ---------- 2. sorting ----------

  function showSortInstructions() {
    screen([
      el("section", { class: "card text" }, [
        el("h2", { text: "Part A" }),
        el("p", { text: "You will now see 24 women's perfume bottles. Look carefully at all of them and group together the bottles that look visually similar to you. You are free to choose the number of groups (between " + CONFIG.MIN_GROUPS + " and " + CONFIG.MAX_GROUPS + ") and the number of bottles in each group. A group can contain a single bottle. Please base your groups on visual appearance only and not on whether you like or dislike the bottles. You can move bottles from one group to another until you are satisfied, then validate your groups." }),
        el("p", { class: "note", text: "How to sort: drag a bottle onto a group, or click a bottle and then click the place where you want to put it. Drop a bottle on \"New group\" to create a group. Double-click a bottle to see it larger." }),
        el("button", { type: "button", class: "primary", text: "Begin", onclick: () => { state.sortStartedAt = new Date(); renderSort(); } })
      ])
    ]);
  }

  function moveBottle(index, target) {
    // remove from current place
    state.unsorted = state.unsorted.filter((i) => i !== index);
    state.groups = state.groups.map((g) => g.filter((i) => i !== index));
    // add to target
    if (target === "unsorted") state.unsorted.push(index);
    else if (target === "new") state.groups.push([index]);
    else state.groups[target].push(index);
    // remove empty groups
    state.groups = state.groups.filter((g) => g.length > 0);
    state.selected = null;
    renderSort();
  }

  function bottleTile(index) {
    const tile = el("div", {
      class: "bottle" + (state.selected === index ? " selected" : ""),
      draggable: "true",
      "data-index": String(index),
      title: "Double-click to enlarge"
    }, [el("img", { src: imgSrc(index), alt: "Bottle " + CONFIG.BOTTLES[index].code, draggable: "false" })]);
    tile.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", String(index));
      e.dataTransfer.effectAllowed = "move";
      tile.classList.add("dragging");
    });
    tile.addEventListener("dragend", () => tile.classList.remove("dragging"));
    tile.addEventListener("click", (e) => {
      e.stopPropagation();
      state.selected = state.selected === index ? null : index;
      renderSort();
    });
    tile.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      openPreview(index);
    });
    return tile;
  }

  function dropZone(node, target) {
    node.addEventListener("dragover", (e) => { e.preventDefault(); node.classList.add("over"); });
    node.addEventListener("dragleave", () => node.classList.remove("over"));
    node.addEventListener("drop", (e) => {
      e.preventDefault();
      node.classList.remove("over");
      const index = Number(e.dataTransfer.getData("text/plain"));
      if (Number.isInteger(index)) moveBottle(index, target);
    });
    node.addEventListener("click", () => {
      if (state.selected !== null) moveBottle(state.selected, target);
    });
    return node;
  }

  function sortStatus() {
    const left = state.unsorted.length;
    const n = state.groups.length;
    if (left > 0) return { ok: false, text: left + (left === 1 ? " bottle" : " bottles") + " still to place. All bottles must be placed in a group." };
    if (n < CONFIG.MIN_GROUPS) return { ok: false, text: "Please create at least " + CONFIG.MIN_GROUPS + " groups." };
    if (n > CONFIG.MAX_GROUPS) return { ok: false, text: "Please create at most " + CONFIG.MAX_GROUPS + " groups." };
    return { ok: true, text: "All bottles are placed in " + n + " groups. You can still change your groups or validate them." };
  }

  function renderSort() {
    const status = sortStatus();

    const tray = dropZone(el("div", { class: "tray zone" + (state.selected !== null ? " target" : "") }), "unsorted");
    if (state.unsorted.length === 0) tray.appendChild(el("p", { class: "empty", text: "All bottles are placed. Drop a bottle here to take it out of its group." }));
    state.unsorted.forEach((i) => tray.appendChild(bottleTile(i)));

    const groupsArea = el("div", { class: "groups" });
    state.groups.forEach((g, gi) => {
      const box = dropZone(el("div", { class: "group zone" + (state.selected !== null ? " target" : "") }, [
        el("div", { class: "group-title", text: "Group " + (gi + 1) + " (" + g.length + ")" })
      ]), gi);
      const inner = el("div", { class: "group-bottles" });
      g.forEach((i) => inner.appendChild(bottleTile(i)));
      box.appendChild(inner);
      groupsArea.appendChild(box);
    });
    if (state.groups.length < CONFIG.MAX_GROUPS) {
      groupsArea.appendChild(dropZone(el("div", { class: "group new zone" + (state.selected !== null ? " target" : "") }, [
        el("div", { class: "group-title", text: "+ New group" }),
        el("p", { class: "empty", text: "Drop a bottle here to create a new group" })
      ]), "new"));
    }

    screen([
      el("div", { class: "sort-header" }, [
        el("h2", { text: "Group the bottles that look visually similar to you" }),
        el("div", { class: "status-line" }, [
          el("span", { class: status.ok ? "status ok" : "status", text: status.text }),
          el("button", { type: "button", class: "primary", text: "Validate my groups", onclick: validateSort })
        ])
      ]),
      el("h3", { text: "Bottles to sort" }),
      tray,
      el("h3", { text: "Your groups" }),
      groupsArea
    ]);
    app.querySelector(".status-line button").disabled = !status.ok;
  }

  function validateSort() {
    if (!sortStatus().ok) return;
    if (!window.confirm("Once validated, your groups can no longer be changed. Do you want to validate them?")) return;
    state.sortValidatedAt = new Date();
    state.descriptions = state.groups.map(() => "");
    showVerbalization();
  }

  // ---------- 3. verbalization ----------

  function showVerbalization() {
    const list = el("div", { class: "describe-list" });
    state.groups.forEach((g, gi) => {
      const area = el("textarea", { rows: "2", id: "desc-" + gi, placeholder: "Describe what the bottles of this group have in common visually" });
      area.value = state.descriptions[gi];
      area.addEventListener("input", () => { state.descriptions[gi] = area.value; });
      const thumbs = el("div", { class: "group-bottles small" });
      g.forEach((i) => {
        const t = el("div", { class: "bottle static" }, [el("img", { src: imgSrc(i), alt: "Bottle " + CONFIG.BOTTLES[i].code })]);
        t.addEventListener("dblclick", () => openPreview(i));
        thumbs.appendChild(t);
      });
      list.appendChild(el("div", { class: "card describe" }, [
        el("div", { class: "group-title", text: "Group " + (gi + 1) }),
        thumbs,
        area
      ]));
    });
    const error = el("p", { class: "error hidden", id: "desc-error", text: "Please describe every group before continuing." });
    screen([
      el("section", { class: "card text" }, [
        el("h2", { text: "Part B" }),
        el("p", { text: "For each group you created, please describe in your own words what the bottles of this group have in common visually. Please use descriptive words and avoid saying whether you like or dislike the bottles." })
      ]),
      list,
      error,
      el("button", { type: "button", class: "primary", text: "Continue", onclick: () => {
        const missing = state.descriptions.some((d) => d.trim() === "");
        if (missing) { error.classList.remove("hidden"); return; }
        showQuestionnaire();
      } })
    ]);
  }

  // ---------- 4. questionnaire ----------

  const QUESTIONS = [
    { id: "q1_age", text: "Q1. What is your age?", type: "number", required: true },
    { id: "q2_gender", text: "Q2. What is your gender?", type: "radio", required: true,
      options: ["Woman", "Man", "Non-binary", "Prefer not to say"] },
    { id: "q3_occupation", text: "Q3. What is your current occupation?", type: "radio", required: true,
      options: ["Student", "Employee / Junior–Mid professional", "Manager / Executive", "Self-employed / Freelancer", "Unemployed / Retired / Other"] },
    { id: "q4_fragrance_industry", text: "Q4. Do you work in the fine fragrance industry?", type: "radio", required: true,
      options: ["Yes", "No"] },
    { id: "q5_role_company", text: "Q5. If yes, please specify your role and for which company.", type: "text", required: false,
      showIf: (a) => a.q4_fragrance_industry === "Yes" },
    { id: "q6_frequency", text: "Q6. How often do you wear fine fragrance / perfume?", type: "radio", required: true,
      options: ["Every day", "Several times a week", "Occasionally (weekends, special occasions)", "Rarely or never"] },
    { id: "q7_obtain", text: "Q7. How do you usually obtain your perfumes?", type: "radio", required: true,
      options: ["I mostly buy them for myself", "I mostly receive them as gifts", "Both equally", "I do not use perfume"] },
    { id: "q8_where", text: "Q8. Where do you typically purchase or browse fragrances? (select all that apply)", type: "checkbox", required: true,
      options: ["Selective perfumeries (e.g., Sephora, Nocibé, Marionnaud)", "Department stores (e.g., Galeries Lafayette, Printemps)", "Brand boutiques", "Duty-free / Airport shops", "Online retailers", "Pharmacies / Mass retail", "I do not buy or browse fragrances", "Other (please specify)"],
      otherId: "q8_other" },
    { id: "q9_favourite", text: "Q9. Which perfume(s) do you currently wear most often, or consider your favorite?", type: "text", required: true },
    { id: "q10_criteria", text: "Q10. Which visual criteria did you consider most when creating your groups? (select all that apply)", type: "checkbox", required: true,
      options: ["Bottle shape / silhouette", "Cap or collar design", "Color of the glass or liquid", "Decorative details (ribbons, bows, engravings, jewels)", "Overall style (classic vs. modern, minimalist vs. ornate)", "Perceived level of luxury or sophistication", "Other (please specify)"],
      otherId: "q10_other" },
    { id: "q11_recognised", text: "Q11. Did you recognize any specific perfume brands or product names among the bottles shown? If yes, please list the ones you recognized. If not, write \"No\".", type: "text", required: true }
  ];

  function readAnswer(q, form) {
    if (q.type === "radio") {
      const c = form.querySelector('input[name="' + q.id + '"]:checked');
      return c ? c.value : "";
    }
    if (q.type === "checkbox") {
      return Array.from(form.querySelectorAll('input[name="' + q.id + '"]:checked')).map((c) => c.value).join(" | ");
    }
    const input = form.querySelector('[name="' + q.id + '"]');
    return input ? input.value.trim() : "";
  }

  function showQuestionnaire() {
    const form = el("form", { class: "card questionnaire", novalidate: "novalidate" });
    QUESTIONS.forEach((q) => {
      const block = el("fieldset", { class: "question", id: "block-" + q.id }, [el("legend", { text: q.text })]);
      if (q.type === "number") {
        block.appendChild(el("input", { type: "number", name: q.id, min: "16", max: "99", inputmode: "numeric" }));
      } else if (q.type === "text") {
        block.appendChild(el("input", { type: "text", name: q.id, maxlength: "300" }));
      } else {
        q.options.forEach((opt) => {
          block.appendChild(el("label", { class: "option" }, [
            el("input", { type: q.type, name: q.id, value: opt }), " " + opt
          ]));
        });
        if (q.otherId) {
          block.appendChild(el("input", { type: "text", name: q.otherId, class: "other", placeholder: "If other, please specify", maxlength: "200" }));
        }
      }
      if (q.showIf) block.classList.add("hidden");
      form.appendChild(block);
    });
    form.addEventListener("change", () => {
      const current = {};
      QUESTIONS.forEach((q) => { current[q.id] = readAnswer(q, form); });
      QUESTIONS.filter((q) => q.showIf).forEach((q) => {
        document.getElementById("block-" + q.id).classList.toggle("hidden", !q.showIf(current));
      });
    });

    const error = el("p", { class: "error hidden", text: "Please answer all questions marked in red." });
    screen([
      el("section", { class: "card text" }, [
        el("h2", { text: "Part C" }),
        el("p", { text: "To finish, please answer a few questions about yourself and your use of perfume." })
      ]),
      form,
      error,
      el("button", { type: "button", class: "primary", text: "Submit my answers", onclick: () => {
        const answers = {};
        let ok = true;
        QUESTIONS.forEach((q) => {
          answers[q.id] = readAnswer(q, form);
          if (q.otherId) answers[q.otherId] = form.querySelector('[name="' + q.otherId + '"]').value.trim();
          const visible = !q.showIf || q.showIf(answers);
          if (!visible) answers[q.id] = "";
          let missing = q.required && visible && answers[q.id] === "";
          if (q.type === "number" && answers[q.id] !== "") {
            const age = Number(answers[q.id]);
            if (!Number.isInteger(age) || age < 16 || age > 99) missing = true;
          }
          document.getElementById("block-" + q.id).classList.toggle("invalid", missing);
          if (missing) ok = false;
        });
        if (!ok) { error.classList.remove("hidden"); return; }
        state.answers = answers;
        finish();
      } })
    ]);
  }

  // ---------- 5. saving ----------

  function buildCsv() {
    const t0 = state.startedAt, tSort = state.sortStartedAt, tVal = state.sortValidatedAt, tEnd = state.finishedAt;
    const header = [
      "participant_id", "set", "condition_source", "started_at", "finished_at",
      "total_duration_s", "sort_duration_s", "n_groups",
      "bottle_code", "bottle_file", "screen_position", "group", "group_size", "group_description"
    ].concat(QUESTIONS.flatMap((q) => q.otherId ? [q.id, q.otherId] : [q.id]))
     .concat(["screen_width", "screen_height"]);
    const rows = [header];
    const groupOf = {};
    state.groups.forEach((g, gi) => g.forEach((i) => { groupOf[i] = gi; }));
    CONFIG.BOTTLES.forEach((b, i) => {
      const gi = groupOf[i];
      rows.push([
        state.participantId, state.set, state.conditionSource,
        t0.toISOString(), tEnd.toISOString(),
        Math.round((tEnd - t0) / 1000), Math.round((tVal - tSort) / 1000), state.groups.length,
        b.code, b.file, state.order.indexOf(i) + 1, gi + 1, state.groups[gi].length, state.descriptions[gi]
      ].concat(QUESTIONS.flatMap((q) => q.otherId ? [state.answers[q.id], state.answers[q.otherId]] : [state.answers[q.id]]))
       .concat([window.screen.width, window.screen.height]));
    });
    return rows.map((r) => r.map(csvCell).join(",")).join("\n");
  }

  async function sendToDataPipe(filename, data) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(DATAPIPE_URL + "data/", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "*/*" },
          body: JSON.stringify({ experimentID: CONFIG.DATAPIPE_ID, filename: filename, data: data })
        });
        if (response.ok) return true;
      } catch (e) { /* try again */ }
      await new Promise((r) => setTimeout(r, 1500));
    }
    return false;
  }

  function downloadButton(filename, data, label) {
    return el("button", { type: "button", class: "secondary", text: label, onclick: () => {
      const blob = new Blob([data], { type: "text/csv" });
      const a = el("a", { href: URL.createObjectURL(blob), download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
    } });
  }

  async function finish() {
    state.finishedAt = new Date();
    const filename = state.set + "_" + state.participantId + ".csv";
    const data = buildCsv();
    screen([el("section", { class: "card text" }, [el("h2", { text: "Saving your answers…" }), el("p", { text: "Please do not close this window." })])]);

    if (!CONFIG.DATAPIPE_ID) {
      state.inProgress = false;
      screen([el("section", { class: "card text" }, [
        el("h2", { text: "Test mode" }),
        el("p", { text: "No DataPipe ID is set in config.js, so the data are not sent to the OSF. Download the file to check it." }),
        downloadButton(filename, data, "Download the data file")
      ])]);
      return;
    }

    const saved = await sendToDataPipe(filename, data);
    state.inProgress = false;
    if (saved) {
      screen([el("section", { class: "card text" }, [
        el("h2", { text: "Thank you!" }),
        el("p", { text: "Your answers have been saved. You can now close this window." })
      ])]);
    } else {
      screen([el("section", { class: "card text" }, [
        el("h2", { text: "Your answers could not be sent" }),
        el("p", { text: "Please download the file below and send it to the research team, who gave you the link to this study." }),
        downloadButton(filename, data, "Download my answers")
      ])]);
    }
  }

  // ---------- photo preview ----------

  const preview = document.getElementById("preview");
  function openPreview(index) {
    document.getElementById("preview-img").src = imgSrc(index);
    preview.classList.remove("hidden");
  }
  function closePreview() { preview.classList.add("hidden"); }
  document.getElementById("preview-close").addEventListener("click", closePreview);
  preview.addEventListener("click", (e) => { if (e.target === preview) closePreview(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePreview(); });

  window.addEventListener("beforeunload", (e) => {
    if (state.inProgress) { e.preventDefault(); e.returnValue = ""; }
  });

  showWelcome();
})();
