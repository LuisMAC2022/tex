/** Reconoce diagnósticos de LaTeX sin almacenar ni enviar el registro. */
(function (T) {
  "use strict";
  function parseLatexLog(log) {
    const text = String(log ?? "").replace(/\r\n?/g, "\n");
    const results = [];
    for (const part of text.split(/\n(?=!)/)) {
      const lineMatch = /^l\.(\d+)\s+(.*)$/m.exec(part);
      const line = lineMatch ? Number(lineMatch[1]) : undefined;
      const missing = /File [`']([\w-]+)\.sty' not found/i.exec(part);
      const clash = /Option clash for package ([\w-]+)/i.exec(part);
      const option = /Unknown option [`']([^'\n]+)' for package [`']([\w-]+)'/i.exec(part);
      const packageError = /! Package ([\w-]+) Error:/i.exec(part);
      let issue;
      if (missing) issue = { kind: "missing-file", package: missing[1] };
      else if (clash) issue = { kind: "option-clash", package: clash[1] };
      else if (option) issue = { kind: "unknown-option", package: option[2], option: option[1] };
      else if (/! Undefined control sequence\./i.test(part)) {
        const command = lineMatch?.[2].match(/\\([A-Za-z]+)\s*$/)?.[1];
        issue = { kind: "undefined-command", command, package: command ? T.packageForCommand(command) : undefined };
      } else if (packageError) issue = { kind: "package-error", package: packageError[1] };
      else if (/TeX capacity exceeded|timed out|compile timeout|tiempo de compilación agotado/i.test(part))
        issue = { kind: "capacity" };
      if (issue) results.push({ ...issue, ...(line === undefined ? {} : { line }) });
    }
    return results;
  }
  Object.assign(T, { parseLatexLog });
})(globalThis.TexNotes);

(function (T) {
  "use strict";
  T.bindPackageLog = function (doc, deps) {
    const $ = selector => doc.querySelector(selector);
    const descriptions = {
      "missing-file": "Falta el archivo de estilo",
      "option-clash": "El paquete se cargó con opciones incompatibles",
      "unknown-option": "La opción no se reconoce",
      "undefined-command": "Comando sin definir",
      "package-error": "Error del paquete",
      capacity: "La compilación superó un límite. Prueba el modo seguro",
    };
    $("#package-analyze").addEventListener("click", () => {
      const issues = T.parseLatexLog($("#package-log").value);
      const list = $("#package-log-results");
      list.replaceChildren();
      deps.message.textContent = issues.length ? "" : "No se encontraron problemas de paquetes reconocibles.";
      const state = deps.document();
      const mapped = issues.some(issue => issue.line) ? T.latexWithLineMap(state) : null;
      const lines = mapped?.source === $("#latex-output").value ? mapped.lines : null;
      for (const issue of issues) {
        const row = doc.createElement("li");
        row.textContent = [descriptions[issue.kind], issue.package, issue.option, issue.command && "\\" + issue.command,
          issue.line && "línea " + issue.line].filter(Boolean).join(" · ");
        function action(label, activate) {
          const button = Object.assign(doc.createElement("button"), { type: "button", className: "secondary", textContent: label });
          button.addEventListener("click", activate);
          row.append(button);
        }
        if (issue.kind === "missing-file") action("Importar .sty", () => $("#package-file").click());
        if (issue.kind === "undefined-command" && issue.package &&
            !state.packages?.declared.some(entry => entry.id === issue.package && entry.enabled)) {
          action("Activar " + issue.package, () => {
            if (deps.toggle(issue.package, true)) {
              deps.query.value = issue.package;
              deps.select(issue.package); deps.renderResults(); deps.query.focus();
            }
          });
        }
        if (issue.package) action("Ver " + issue.package, () => {
          deps.query.value = issue.package; deps.select(issue.package); deps.renderResults(); deps.query.focus();
        });
        const path = lines?.get(issue.line);
        if (path) action("Ir al bloque", () => {
          deps.close();
          // El evento close restaura el foco al invocador antes de navegar.
          doc.querySelector("#package-dialog").addEventListener("close", () => deps.goToBlock(path), { once: true });
        });
        list.append(row);
      }
    });
  };
})(globalThis.TexNotes);
