const headers = {
  id: ["ai id", "aiid", "ai id (unique)"],
  name: ["name", "title", "use case name", "use case or tool name"],
  type: ["type", "record type"],
  purpose: ["purpose", "purpose and scope"],
  area: ["area", "where used", "business area"],
  status: ["status", "lifecycle status"],
  businessOwner: ["business owner"],
  productOwner: ["product owner"],
  dataScience: ["data science", "responsible data science member"],
  role: ["role", "ai act role", "dôvera’s ai act role", "dôvera's ai act role"],
  classification: ["classification", "ai act risk evaluation", "ai act classification"],
  transparency: ["article 50", "article 50 transparency"],
  risk: ["risk", "internal risk", "internal residual risk"],
  flags: ["data and action flags"],
  related: ["related ai id"],
  vendor: ["vendor", "vendor / service name"],
  jiraKey: ["jira issue key"],
  jiraUrl: ["jira delivery link"],
  assessmentUrl: ["ai assessment link"],
  reviewUrl: ["privacy / security review link"],
  architectureUrl: ["architecture link"],
  confluencePageId: ["confluence page id"],
  runbookUrl: ["runbook link"],
  repositoryUrl: ["repository link"],
  repositoryId: ["git repository id", "repository id"],
  releaseUrl: ["release / pipeline link"],
  pipelineId: ["azure devops pipeline id", "pipeline id"],
  evidenceUrl: ["evaluation and security evidence link"],
  azureResourceId: ["azure resource or deployment id"],
  azureApiVersion: ["azure arm api version"],
  monitorUrl: ["monitoring link"],
  supplierUrl: ["contract or supplier review link"],
};

function normalize(value) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function parseCsv(input, delimiter = "auto") {
  const csv = input.replace(/^\uFEFF/, "");
  if (delimiter === "auto") {
    const firstLine = csv.split(/\r?\n/, 1)[0];
    const fields = firstLine.replace(/"(?:[^"]|"")*"/g, "");
    delimiter = (fields.match(/;/g) || []).length > (fields.match(/,/g) || []).length ? ";" : ",";
  }

  const rows = [];
  let row = [];
  let field = "";
  let state = "start";
  function endField() {
    row.push(field);
    field = "";
    state = "start";
  }
  function endRow() {
    endField();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  }

  for (let index = 0; index < csv.length; index++) {
    const character = csv[index];
    if (state === "quoted") {
      if (character !== '"') field += character;
      else if (csv[index + 1] === '"') {
        field += '"';
        index++;
      } else state = "closed";
    } else if (character === delimiter) {
      endField();
    } else if (character === "\r" || character === "\n") {
      if (character === "\r" && csv[index + 1] === "\n") index++;
      endRow();
    } else if (character === '"' && state === "start") {
      state = "quoted";
    } else {
      if (state === "closed" || character === '"') throw new Error("Unexpected quote in CSV.");
      field += character;
      state = "bare";
    }
  }

  if (state === "quoted") throw new Error("Unclosed quoted CSV field.");
  endRow();
  if (!rows.length) throw new Error("The CSV is empty.");
  const [keys, ...data] = rows;
  const normalized = keys.map(normalize);
  if (new Set(normalized).size !== keys.length || normalized.includes("")) {
    throw new Error("CSV headers must be unique and non-empty.");
  }
  return data.map((values, index) => {
    if (values.length !== keys.length)
      throw new Error("CSV record " + (index + 1) + " has an unexpected number of fields.");
    return Object.fromEntries(keys.map((key, column) => [key.trim(), values[column]]));
  });
}

function readRows({ format = "csv", text, delimiter = "auto" }) {
  if (typeof text !== "string") throw new Error("Provide a CSV or JSON file.");
  if (!["auto", ",", ";"].includes(delimiter)) throw new Error("Unsupported delimiter.");
  if (!["csv", "json"].includes(format)) throw new Error("Unsupported import format.");
  if (format === "csv") return parseCsv(text, delimiter);
  const data = JSON.parse(text.replace(/^\uFEFF/, ""));
  const rows = Array.isArray(data) ? data : data?.value;
  if (
    !Array.isArray(rows) ||
    rows.some((row) => !row || Array.isArray(row) || typeof row !== "object")
  ) {
    throw new Error("JSON must be an array of row objects or a Graph value array.");
  }
  return rows.map((row) => (row.fields && typeof row.fields === "object" ? row.fields : row));
}

function textValue(value) {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(textValue).join(", ");
  if (typeof value === "object")
    return textValue(value.Url ?? value.url ?? value.displayName ?? value.email);
  return String(value).trim();
}

function registryImport(input, current) {
  const rows = readRows(input);
  if (!rows.length) throw new Error("The file has no registry records.");
  if (
    input.mapping != null &&
    (!input.mapping || typeof input.mapping !== "object" || Array.isArray(input.mapping))
  ) {
    throw new Error("Column mapping must be a JSON object.");
  }
  const seen = new Set();
  const old = new Map(current.map((row) => [row.id, row]));
  const staged = rows.map((row, index) => {
    const values = new Map(Object.entries(row).map(([key, value]) => [normalize(key), value]));
    const parsed = {};
    for (const [field, aliases] of Object.entries(headers)) {
      const override = input.mapping?.[field];
      const candidates =
        typeof override === "string" ? [normalize(override)] : [normalize(field), ...aliases];
      const key = candidates.find((candidate) => values.has(candidate));
      if (key !== undefined) parsed[field] = textValue(values.get(key));
      else if (typeof override === "string")
        throw new Error("Mapped column not found: " + override);
    }

    parsed.id = parsed.id?.toUpperCase();
    if (!parsed.id || !/^[A-Z0-9][A-Z0-9._-]{0,47}$/.test(parsed.id) || !parsed.name) {
      throw new Error(
        "Record " + (index + 1) + " needs a valid AI ID and name. Check the column mapping.",
      );
    }
    if (seen.has(parsed.id)) throw new Error("Duplicate AI ID: " + parsed.id);
    seen.add(parsed.id);
    return { ...old.get(parsed.id), ...parsed };
  });

  const counts = { added: 0, updated: 0, unchanged: 0, absent: 0 };
  const changes = staged.map((row) => {
    const previous = old.get(row.id);
    const type = !previous
      ? "added"
      : Object.keys(row).some((key) => previous[key] !== row[key])
        ? "updated"
        : "unchanged";
    counts[type]++;
    return { id: row.id, name: row.name, type };
  });
  const absent = current.filter((row) => !seen.has(row.id));
  counts.absent = absent.length;
  changes.push(...absent.map(({ id, name }) => ({ id, name, type: "absent" })));
  return { records: [...staged, ...absent], counts, changes };
}

module.exports = { parseCsv, readRows, registryImport };
