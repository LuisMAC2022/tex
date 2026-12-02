(function (T) {
  "use strict";

  function pickerTargets(state) {
    return T.referenceTargets(state, { includeUnlabeled: true }).map(target => {
      const block = T.blockAtPath(state.blocks, target.path);
      const preview = block.type === "table" ? T.normalizeTable(block.table).rows[0].join(" · ") : block.content;
      return { ...target, id: block.id, preview: (preview || "").trim().split(/\r?\n/, 1)[0] };
    });
  }

  function filterPickerTargets(targets, query, type = "") {
    const words = T.normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
    return targets.filter(target => {
      const text = T.normalizeSearch([target.word, target.number ?? "", target.title, target.label,
        T.blockLabel(target.typeId)].join(" "));
      return (!type || target.typeId === type) && words.every(word => text.includes(word));
    });
  }

  function consecutive(targets) {
    if (targets.length < 2 || targets.some(target => target.typeId !== targets[0].typeId || target.number == null)) return false;
    const parts = targets.map(target => String(target.number).split("."));
    const prefix = parts[0].slice(0, -1).join(".");
    const start = Number(parts[0].at(-1));
    return parts.every((part, i) => part.slice(0, -1).join(".") === prefix && Number(part.at(-1)) === start + i);
  }

  function planReference(state, ids, before, mode) {
    let blocks = state.blocks;
    const picked = pickerTargets(state).filter(target => ids.includes(target.id));
    const used = T.flattenBlocks(blocks).flatMap(({ block }) => [T.labelOf(block),
      ...T.documentCommands(block).filter(command => command.name === "label").map(command => command.arg)]).filter(Boolean);
    const labels = [];
    for (const target of picked) {
      const label = target.label || T.labelFromTitle(target.title, T.blockType(target.typeId).labelPrefix, used);
      if (!target.label) {
        const change = T.updateBlock(blocks, target.path, { label });
        if (!change) continue;
        blocks = change;
        used.push(label);
      }
      labels.push(label);
    }
    const targets = T.referenceTargets({ ...state, blocks }).filter(target => labels.includes(target.label));
    if (!targets.length) return { blocks: state.blocks, text: "" };
    if (state.packages?.declared.some(entry => entry.id === "cleveref" && entry.enabled)) {
      const command = T.crefCommandFor(before, mode);
      return { blocks, text: T.crefFor(labels, targets, { command, capital: command === "Cref", range: consecutive(targets) }) };
    }
    const references = targets.map((target, index) => T.plainReference(target, index ? "" : before, mode));
    return { blocks, text: references.length < 2 ? references[0] : references.slice(0, -1).join(", ") + " y " + references.at(-1) };
  }

  function planCitation(references, ids, narrative) {
    const keys = T.citationOptions(references).filter(entry => ids.includes(entry.key)).map(entry => entry.insert);
    return keys.length ? "\\" + (narrative ? "citet" : "citep") + "{" + keys.join(",") + "}" : "";
  }

  const fieldSnapshot = field => ({
    value: field.value, selectionStart: field.selectionStart, selectionEnd: field.selectionEnd, selectionDirection: field.selectionDirection,
  });

  function createReferencePicker(doc, { state, field, blockType, stamp, commit, openBibliography, preview, announce }) {
    const dialog = doc.querySelector("#reference-picker");
    const search = doc.querySelector("#reference-search");
    const list = doc.querySelector("#reference-picker-list");
    const filters = doc.querySelector("#reference-picker-filters");
    const citationStyle = doc.querySelector("#reference-citation-style");
    const empty = doc.querySelector("#reference-picker-empty");
    const addReferences = doc.querySelector("#reference-open-bibliography");
    const insert = doc.querySelector("#reference-insert");
    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    const selected = new Set();
    let origin, scope, type, index, items, anchor, completed;

    function create(tag, text, parent) {
      const node = doc.createElement(tag);
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    }

    function changeTab(tab) {
      scope = tab;
      type = "";
      index = 0;
      anchor = null;
      selected.clear();
      search.value = "";
      paint();
    }

    function paint() {
      const bibliography = scope === "bibliography";
      const snapshot = state();
      const targets = bibliography ? [] : pickerTargets(snapshot);
      const citations = bibliography ? T.citationOptions(snapshot.references) : [];
      const query = T.normalizeSearch(search.value).trim();
      items = bibliography ? citations.filter(entry => T.normalizeSearch(entry.label + " " + entry.detail).includes(query))
        .map(entry => ({ ...entry, id: entry.key })) : filterPickerTargets(targets, query, type);
      if (!bibliography) {
        const order = [...new Set(items.map(item => item.typeId))];
        items = order.flatMap(id => items.filter(item => item.typeId === id));
      }
      tabs.forEach(tab => {
        const active = tab.dataset.scope === scope;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      citationStyle.hidden = !bibliography;
      filters.hidden = bibliography || !targets.length;
      const focusedFilter = doc.activeElement?.dataset.type;
      filters.replaceChildren();
      for (const id of ["", ...new Set(targets.map(target => target.typeId))]) {
        const chip = create("button", id ? T.blockType(id).heading : "Todos", filters);
        chip.type = "button";
        chip.dataset.type = id;
        chip.setAttribute("aria-pressed", String(id === type));
        chip.addEventListener("click", () => { type = id; index = 0; anchor = null; paint(); });
        if (id === focusedFilter) chip.focus();
      }
      list.replaceChildren();
      dialog.querySelector('[role="tabpanel"]').setAttribute("aria-labelledby", bibliography ? "reference-tab-bibliography" : "reference-tab-blocks");
      list.tabIndex = items.length ? 0 : -1;
      list.setAttribute("aria-labelledby", bibliography ? "reference-tab-bibliography" : "reference-tab-blocks");
      empty.hidden = Boolean(items.length);
      empty.textContent = bibliography && !citations.length ? "Todavía no hay referencias bibliográficas." : "No hay coincidencias.";
      addReferences.hidden = !bibliography || Boolean(citations.length);
      const groups = new Map();
      items.forEach((item, position) => {
        let parent = list;
        if (item.typeId) {
          if (!groups.has(item.typeId)) {
            const group = create("div", "", list);
            group.setAttribute("role", "group");
            group.setAttribute("aria-label", item.word);
            create("p", item.word, group).setAttribute("aria-hidden", "true");
            groups.set(item.typeId, group);
          }
          parent = groups.get(item.typeId);
        }
        const row = create("div", "", parent);
        row.id = "reference-option-" + position;
        row.dataset.index = position;
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(selected.has(item.id)));
        const heading = item.typeId ? item.word + (item.number == null ? "" : " " + item.number) : item.label;
        create("strong", heading, row);
        if (item.title) create("span", item.title, row);
        create("small", item.typeId ? item.label || "sin etiqueta" : item.detail, row);
        if (item.preview) preview(create("span", "", row), item.preview, item.typeId, true);
      });
      move(index, false);
      setSelections();
    }

    function move(next, scroll = true) {
      list.querySelector("[data-active]")?.removeAttribute("data-active");
      index = Math.min(Math.max(0, next), items.length - 1);
      const option = doc.getElementById("reference-option-" + index);
      if (!option) { list.removeAttribute("aria-activedescendant"); return; }
      list.setAttribute("aria-activedescendant", option.id);
      option.dataset.active = "";
      if (scroll) option.scrollIntoView({ block: "nearest" });
    }

    function setSelections() {
      for (const row of list.querySelectorAll("[role=option]")) {
        row.setAttribute("aria-selected", String(selected.has(items[Number(row.dataset.index)].id)));
      }
      insert.disabled = !selected.size;
    }

    function choose(range = false) {
      if (!items[index]) return;
      if (range && anchor !== null) {
        for (let i = Math.min(anchor, index); i <= Math.max(anchor, index); i++) selected.add(items[i].id);
      } else {
        const key = items[index].id;
        if (!selected.delete(key)) selected.add(key);
        anchor = index;
      }
      setSelections();
    }

    function accept() {
      if (!selected.size || origin.stamp !== stamp() || origin.edit.value !== field.value) return;
      const snapshot = state(), ids = [...selected];
      const before = origin.edit.value.slice(0, origin.start);
      const mode = T.mathContextAt(origin.edit.value, origin.start, blockType());
      const plan = scope === "bibliography" ? { blocks: snapshot.blocks,
        text: planCitation(snapshot.references, ids, dialog.querySelector("#reference-narrative").checked) } :
        planReference(snapshot, ids, before, mode);
      if (!plan.text) return;
      const edit = T.insertAtSelection({ value: origin.edit.value, selectionStart: origin.start,
        selectionEnd: origin.end, insertion: plan.text });
      completed = true;
      dialog.close();
      commit(plan.blocks, edit, origin.edit, plan.blocks !== snapshot.blocks);
      announce(scope === "bibliography" ? "Cita insertada." : "Referencia insertada.");
    }

    function open(tab = "blocks", start, end) {
      if (dialog.open) return;
      const edit = fieldSnapshot(field);
      origin = { edit, stamp: stamp(), start: start ?? edit.selectionStart, end: end ?? edit.selectionEnd };
      completed = false;
      const narrative = tab === "bibliography-narrative";
      dialog.querySelector(narrative ? "#reference-narrative" : "#reference-parenthetical").checked = true;
      changeTab(narrative ? "bibliography" : tab);
      dialog.showModal();
      search.focus();
    }

    tabs.forEach(tab => {
      tab.addEventListener("click", () => changeTab(tab.dataset.scope));
      tab.addEventListener("keydown", event => {
        const next = { ArrowLeft: tabs.find(button => button !== tab), ArrowRight: tabs.find(button => button !== tab),
          Home: tabs[0], End: tabs.at(-1) }[event.key];
        if (!next) return;
        event.preventDefault();
        changeTab(next.dataset.scope);
        next.focus();
      });
    });
    search.addEventListener("input", () => { index = 0; anchor = null; paint(); });
    search.addEventListener("keydown", event => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key) || !items.length) return;
      event.preventDefault();
      move(event.key === "ArrowDown" ? 0 : items.length - 1);
      list.focus();
    });
    list.addEventListener("click", event => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      move(Number(option.dataset.index));
      choose(event.shiftKey);
      list.focus();
    });
    list.addEventListener("keydown", event => {
      const movement = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1,
        PageDown: index + 8, PageUp: index - 8 };
      if (Object.hasOwn(movement, event.key)) {
        if (event.shiftKey && anchor === null) anchor = index;
        move(movement[event.key]);
        if (event.shiftKey) choose(true);
      } else if (event.key === " " && !event.ctrlKey && !event.metaKey) choose(event.shiftKey);
      else if (event.key === "Enter") { if (!selected.size) choose(); accept(); }
      else if (event.key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey)) {
        items.forEach(item => selected.add(item.id));
        setSelections();
      } else return;
      event.preventDefault();
    });
    dialog.addEventListener("close", () => {
      if (!completed && origin.stamp === stamp()) {
        field.focus();
        field.setSelectionRange(origin.edit.selectionStart, origin.edit.selectionEnd, origin.edit.selectionDirection);
      }
    });
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    addReferences.addEventListener("click", () => {
      completed = true;
      dialog.close();
      openBibliography();
    });
    insert.addEventListener("click", accept);
    return { open };
  }

  Object.assign(T, { pickerTargets, filterPickerTargets, planReference, planCitation, fieldSnapshot, createReferencePicker });
})(globalThis.TexNotes);
