import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { aigoRequest } from "../../../infrastructure/repositories/aigo.repository";
import { useCan } from "../../../application/hooks/useCan";
import { Button } from "../../components/button";
import SearchBox from "../../components/Search/SearchBox";
import TableFilter from "../../components/Table/TableFilter";
import { useFilterBy } from "../../../application/hooks/useFilterBy";
import StandardModal from "../../components/Modals/StandardModal";
type Meta = {
  recordType: string;
  area: string;
  productOwner: string;
  dataScienceOwner: string;
  internalRisk: string;
  phase: string;
  classification: string;
  transparency: string;
  role: string;
  vendor: string;
  flags: string;
  links: Record<string, string>;
  externalIdentifiers?: Record<string, string>;
  retirementReason: string;
};
type Mapping = {
  id: string;
  aiId: string;
  connectionId: string;
  nativeId: string;
  provider: string;
  active: boolean;
  revision: number;
  freshness?: string;
  lastSuccessAt?: string;
  error?: string;
};
type Entry = {
  aiId: string;
  projectId: number;
  ucId: string;
  name: string;
  purpose: string;
  businessOwner: string;
  classification: string;
  lifecycle: string;
  mode: string;
  revision: number;
  metadata: Meta;
  mappings: Mapping[];
  attention?: string[];
  evidence?: {
    id: string;
    provider: string;
    observedAt: string;
    mappingId: string;
    mode: string;
    items: { id: string; title: string; status: string; url?: string }[];
  }[];
  history?: { id: string; action: string; reason: string; created_at: string }[];
  costs?: Costs;
};
type Costs = {
  period: string | null;
  totals: { currency: string; amount: string }[];
  rows: {
    aiId: string | null;
    amount: string;
    currency: string;
    attribution: string;
    scope: string;
    resourceId: string;
  }[];
  warning: string | null;
};
type Connection = {
  id: string;
  revision: number;
  name: string;
  provider: string;
  baseUrl: string;
  scope: string;
  username: string;
  enabled: boolean;
  intervalMinutes: number;
  staleHours: number;
  aiIdField: string;
  mode: string;
  hasCredential: boolean;
};
const emptyMeta: Meta = {
  recordType: "USE_CASE",
  area: "",
  productOwner: "",
  dataScienceOwner: "",
  internalRisk: "Pending",
  phase: "Idea",
  classification: "Pending",
  transparency: "Pending",
  role: "",
  vendor: "",
  flags: "",
  links: {},
  retirementReason: "",
};
const emptyConnection = {
  name: "",
  provider: "github",
  baseUrl: "https://api.github.com",
  scope: "",
  username: "",
  enabled: false,
  intervalMinutes: 15,
  staleHours: 24,
  aiIdField: "AI_ID",
  mode: "demo",
  token: "",
  clientId: "",
  tenantId: "",
  clientSecret: "",
  changeReason: "",
};
function errorText(e: unknown): string {
  const value = e as { response?: { data?: { error?: string } }; message?: string };
  return value.response?.data?.error || value.message || "Request failed";
}
function JsonView({ value }: { value: unknown }) {
  return (
    <Box
      component="pre"
      sx={{
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        fontSize: 12,
        maxHeight: 360,
        overflow: "auto",
      }}
    >
      {JSON.stringify(value, null, 2)}
    </Box>
  );
}
function PairEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}) {
  const pairs = Object.entries(value);
  return (
    <Stack spacing={1}>
      <Typography>{label}</Typography>
      {pairs.map(([key, value], index) => (
        <Stack key={index} direction="row" spacing={1}>
          <TextField
            size="small"
            label={label + " name"}
            value={key}
            onChange={(e) => {
              const next = [...pairs];
              next[index] = [e.target.value, value];
              onChange(Object.fromEntries(next));
            }}
          />
          <TextField
            size="small"
            fullWidth
            label={label + " value"}
            value={value}
            onChange={(e) => {
              const next = [...pairs];
              next[index] = [key, e.target.value];
              onChange(Object.fromEntries(next));
            }}
          />
          <Button onClick={() => onChange(Object.fromEntries(pairs.filter((_, i) => i !== index)))}>
            Remove
          </Button>
        </Stack>
      ))}
      <Button onClick={() => onChange({ ...value, ["new-" + pairs.length]: "" })}>
        Add {label.toLowerCase()}
      </Button>
    </Stack>
  );
}
function CostRows({ value }: { value?: Costs | null }) {
  return (
    <Stack spacing={2}>
      {value?.warning && <Alert severity="info">{value.warning}</Alert>}
      <Typography>Billing period: {value?.period || "Not available"}</Typography>
      <Stack direction="row" spacing={1}>
        {value?.totals.map((t) => (
          <Chip key={t.currency} label={t.currency + " " + t.amount} />
        ))}
      </Stack>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Attributed costs">
          <TableHead>
            <TableRow>
              {["AI ID", "Scope / resource", "Attribution", "Amount", "Currency"].map((h) => (
                <TableCell key={h}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {value?.rows.map((r, i) => (
              <TableRow key={i}>
                <TableCell>{r.aiId || "Unmapped"}</TableCell>
                <TableCell>
                  {r.scope}
                  <Typography variant="caption" display="block" sx={{ overflowWrap: "anywhere" }}>
                    {r.resourceId}
                  </Typography>
                </TableCell>
                <TableCell>{r.attribution}</TableCell>
                <TableCell>{r.amount}</TableCell>
                <TableCell>{r.currency}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {!value?.rows.length && (
        <Typography color="text.secondary">
          No cost rows for the selected reporting period.
        </Typography>
      )}
    </Stack>
  );
}
export default function AigoWorkspace() {
  const { aiId } = useParams(),
    navigate = useNavigate(),
    canEdit = useCan("useCase.edit"),
    canAdmin = useCan("extension.admin");
  const [tab, setTab] = useState(0),
    [entries, setEntries] = useState<Entry[]>([]),
    [selected, setSelected] = useState<Entry | null>(null),
    [connections, setConnections] = useState<Connection[]>([]),
    [runs, setRuns] = useState<unknown[]>([]),
    [costs, setCosts] = useState<Costs | null>(null),
    [search, setSearch] = useState(""),
    [stage, setStage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false),
    [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false),
    [draft, setDraft] = useState({
      name: "",
      purpose: "",
      businessOwner: "",
      metadata: { ...emptyMeta },
      changeReason: "",
    });
  const [connectionEdit, setConnectionEdit] = useState<string | null>(null),
    [connectionDraft, setConnectionDraft] = useState(emptyConnection),
    [connectionRevision, setConnectionRevision] = useState<number>();
  const [mapping, setMapping] = useState({ aiId: "", connectionId: "", nativeId: "", reason: "" });
  const [csv, setCsv] = useState(""),
    [preview, setPreview] = useState<{ id: string; preview: unknown } | null>(null),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState<{ answer: string; references: unknown[] } | null>(null);
  const [billing, setBilling] = useState({
      scope: "",
      period: new Date().toISOString().slice(0, 7),
      asOf: new Date().toISOString().slice(0, 10),
      closed: false,
      complete: true,
      correction: false,
      confirmed: false,
      reason: "",
      text: "AI ID,Resource ID,Amount,Currency\n",
    }),
    [rule, setRule] = useState(
      '{"scope":"","resourceId":"","from":"2026-01","shares":[{"aiId":"AI-001","percentage":"100"}],"reason":""}',
    );
  const [costPeriod, setCostPeriod] = useState("");
  const loadVersion = useRef(0);
  const load = useCallback(
    async (shouldCommit: () => boolean = () => true) => {
      const version = ++loadVersion.current;
      const [portfolio, detail, financial, admin] = await Promise.all([
        aigoRequest<{ entries: Entry[] }>("/portfolio"),
        aiId ? aigoRequest<Entry>("/entries/" + encodeURIComponent(aiId)) : Promise.resolve(null),
        aigoRequest<Costs>(
          "/costs" + (costPeriod ? "?period=" + encodeURIComponent(costPeriod) : ""),
        ),
        canAdmin
          ? aigoRequest<{ connections: Connection[]; runs: unknown[] }>("/connections")
          : Promise.resolve(null),
      ]);
      if (version !== loadVersion.current || !shouldCommit()) return;
      setEntries(portfolio.entries);
      setSelected(detail);
      setCosts(financial);
      setConnections(admin?.connections || []);
      setRuns(admin?.runs || []);
      setLoaded(true);
    },
    [aiId, canAdmin, costPeriod],
  );
  useEffect(() => {
    let active = true;
    load(() => active).catch((e) => {
      if (active) setError(errorText(e));
    });
    return () => {
      active = false;
    };
  }, [load]);
  async function run(work: () => Promise<void>) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function edit(entry?: Entry) {
    setDraft({
      name: entry?.name || "",
      purpose: entry?.purpose || "",
      businessOwner: entry?.businessOwner || "",
      metadata: { ...emptyMeta, ...entry?.metadata },
      changeReason: "",
    });
    setEditing(true);
  }
  const getFieldValue = (e: Entry, key: string) =>
    key === "area"
      ? e.metadata.area
      : key === "risk"
        ? e.metadata.internalRisk
        : key === "lifecycle"
          ? e.lifecycle
          : e.businessOwner;
  const filters = useFilterBy<Entry>(getFieldValue);
  const filtered = filters
    .filterData(entries)
    .filter(
      (e) =>
        (!stage || e.lifecycle === stage) &&
        JSON.stringify(e).toLowerCase().includes(search.toLowerCase()),
    );
  const field = (
    label: string,
    value: string,
    onChange: (s: string) => void,
    options?: string[],
    multiline = false,
  ) => (
    <TextField
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      select={Boolean(options)}
      multiline={multiline}
      minRows={multiline ? 3 : undefined}
      size="small"
      fullWidth
    >
      {options?.map((o) => (
        <MenuItem key={o} value={o}>
          {o}
        </MenuItem>
      ))}
    </TextField>
  );
  return (
    <Stack
      spacing={3}
      sx={{
        p: { xs: 2, md: 4 },
        maxWidth: 1600,
        mx: "auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h4">AIGO workspace</Typography>
          <Typography color="text.secondary">
            One registry. Connected evidence. Permanent AI IDs.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button disabled={busy} onClick={() => void run(load)}>
            Refresh
          </Button>
          {canEdit && (
            <Button
              onClick={() => {
                navigate("/aigo");
                edit();
              }}
            >
              Add entry
            </Button>
          )}
        </Stack>
      </Stack>
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {notice && <Alert severity="success">{notice}</Alert>}
      {busy && <CircularProgress size={20} />}
      <Tabs
        value={tab}
        onChange={(_, v: number) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
      >
        <Tab label="Portfolio" />
        <Tab label="Costs" />
        {canAdmin && <Tab label="Connections & imports" />}
        <Tab label="Ask AIGO" />
      </Tabs>
      {tab === 0 && (
        <>
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            {[
              ["Registered", entries.length],
              ["Live", entries.filter((e) => e.lifecycle === "Live").length],
              ["Needs attention", entries.filter((e) => e.attention?.length).length],
              ["Retired", entries.filter((e) => e.lifecycle === "Retired").length],
            ].map(([label, value]) => (
              <Paper key={String(label)} variant="outlined" sx={{ p: 2, minWidth: 150, flex: 1 }}>
                <Typography color="text.secondary">{label}</Typography>
                <Typography variant="h4">{value}</Typography>
              </Paper>
            ))}
          </Stack>
          {selected ? (
            <>
              <Button onClick={() => navigate("/aigo")}>← Portfolio</Button>
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip label={selected.aiId} />
                    <Chip label={selected.lifecycle} />
                    <Chip label={selected.mode === "demo" ? "Demo data" : "Registry data"} />
                  </Stack>
                  <Typography variant="h5">{selected.name}</Typography>
                  <Typography sx={{ whiteSpace: "pre-wrap" }}>{selected.purpose}</Typography>
                  <Typography>Business owner: {selected.businessOwner}</Typography>
                  <Typography>
                    Classification: {selected.classification} · Internal risk:{" "}
                    {selected.metadata.internalRisk || "Pending"}
                  </Typography>
                  <Typography>
                    Area: {selected.metadata.area || "Unassigned"} · Product owner:{" "}
                    {selected.metadata.productOwner || "Unassigned"}
                  </Typography>
                  <Link to={"/project-view?projectId=" + selected.projectId}>
                    Open VerifyWise governance record
                  </Link>
                  {canEdit && (
                    <Stack direction="row" gap={1} flexWrap="wrap">
                      <Button onClick={() => edit(selected)}>Edit registry</Button>
                      {["live", selected.lifecycle === "Retired" ? "restore" : "retire"].map(
                        (action) => (
                          <Button
                            key={action}
                            onClick={() => {
                              const reason = window.prompt("Reason for " + action);
                              if (reason)
                                void run(async () => {
                                  await aigoRequest(
                                    "/entries/" + selected.aiId + "/lifecycle",
                                    "POST",
                                    { action, reason },
                                    selected.revision,
                                  );
                                  await load();
                                });
                            }}
                          >
                            {action === "live"
                              ? "Go live (approval gated)"
                              : action === "restore"
                                ? "Restore"
                                : "Retire"}
                          </Button>
                        ),
                      )}
                    </Stack>
                  )}
                </Stack>
              </Paper>
              <Typography variant="h6">Linked source objects</Typography>
              {selected.mappings.map((m) => (
                <Paper key={m.id} variant="outlined" sx={{ p: 2 }}>
                  <Typography>
                    {m.provider} · {m.nativeId} · {m.active ? "Active" : "Inactive"}
                  </Typography>
                  <Typography color="text.secondary">
                    Last success: {m.lastSuccessAt || "Never"}
                  </Typography>
                  {m.error && <Alert severity="warning">{m.error}</Alert>}
                  {canAdmin && m.active && (
                    <Button
                      onClick={() => {
                        const reason = window.prompt("Reason to deactivate mapping");
                        if (reason)
                          void run(async () => {
                            await aigoRequest("/mappings", "POST", { ...m, active: false, reason });
                            await load();
                          });
                      }}
                    >
                      Deactivate mapping
                    </Button>
                  )}
                </Paper>
              ))}
              {!selected.mappings.length && (
                <Alert severity="info">
                  No source mappings yet. Add a mapping under Connections & imports.
                </Alert>
              )}
              <Typography variant="h6">Latest evidence</Typography>
              {selected.evidence?.map((s) => (
                <Paper key={s.id} variant="outlined" sx={{ p: 2 }}>
                  <Typography>
                    {s.provider} · {s.mode} · observed {s.observedAt}
                  </Typography>
                  {canAdmin && s.mode === "demo" && (
                    <Button
                      onClick={() => {
                        const items = window.prompt(
                          "Edit demonstration evidence items (JSON array)",
                          JSON.stringify(s.items, null, 2),
                        );
                        if (items) {
                          const reason = window.prompt("Reason for changing demo evidence");
                          if (reason)
                            void run(async () => {
                              const m = selected.mappings.find((m) => m.id === s.mappingId);
                              await aigoRequest(
                                "/mappings/" + s.mappingId + "/demo-evidence",
                                "POST",
                                { items: JSON.parse(items), reason, revision: m?.revision },
                              );
                              await load();
                            });
                        }
                      }}
                    >
                      Edit demo evidence
                    </Button>
                  )}
                  {s.items.slice(0, 100).map((i, k) => (
                    <Typography key={i.id + "-" + k}>
                      {i.title} — {i.status}
                    </Typography>
                  ))}
                  {s.items.length > 100 && (
                    <Typography>
                      {s.items.length} items in the API snapshot; showing the first 100.
                    </Typography>
                  )}
                </Paper>
              ))}
              <Typography variant="h6">Cost and change history</Typography>
              <CostRows value={selected.costs} />
              {selected.history?.map((h) => (
                <Typography key={h.id}>
                  {h.created_at} · {h.action} · {h.reason}
                </Typography>
              ))}
            </>
          ) : (
            <>
              <Stack direction={{ xs: "column", md: "row" }} gap={2}>
                <SearchBox
                  value={search}
                  onChange={setSearch}
                  placeholder="Search AI ID, owner or name"
                />
                {field("Lifecycle", stage, setStage, [
                  "",
                  "Idea",
                  "Assessment",
                  "Pilot",
                  "Live",
                  "Paused",
                  "Retired",
                ])}
              </Stack>
              <TableFilter<Entry>
                columns={[
                  {
                    id: "lifecycle",
                    label: "Lifecycle",
                    type: "select",
                    options: ["Idea", "Assessment", "Pilot", "Live", "Paused", "Retired"].map(
                      (value) => ({ value, label: value }),
                    ),
                  },
                  { id: "area", label: "Area", type: "text" },
                  { id: "risk", label: "Internal risk", type: "text" },
                  { id: "businessOwner", label: "Business owner", type: "text" },
                ]}
                data={entries}
                getFieldValue={getFieldValue}
                onFilterChange={filters.handleFilterChange}
              />
              <TableContainer component={Paper} variant="outlined">
                <Table aria-label="AIGO portfolio">
                  <TableHead>
                    <TableRow>
                      {[
                        "AI ID / name",
                        "Owner / area",
                        "Lifecycle",
                        "Risk",
                        "Evidence",
                        "Attention",
                      ].map((h) => (
                        <TableCell key={h}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filtered.map((e) => (
                      <TableRow key={e.aiId} hover>
                        <TableCell>
                          <Link to={"/aigo/" + encodeURIComponent(e.aiId)}>
                            {e.aiId} · {e.name}
                          </Link>
                          <Typography variant="caption" display="block">
                            {e.metadata.recordType === "AI_TOOL" ? "AI tool" : "Use case"} ·{" "}
                            {e.mode === "demo" ? "Demo data" : "Registry data"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {e.businessOwner}
                          <Typography variant="caption" display="block">
                            {e.metadata.area}
                          </Typography>
                        </TableCell>
                        <TableCell>{e.lifecycle}</TableCell>
                        <TableCell>{e.metadata.internalRisk || "Pending"}</TableCell>
                        <TableCell>
                          {e.mappings.length
                            ? e.mappings.map((m) => m.provider + ": " + m.freshness).join(", ")
                            : "Not connected"}
                        </TableCell>
                        <TableCell>{e.attention?.join(" · ") || "None"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              {loaded && !filtered.length && (
                <Alert severity="info">
                  No matching entries. Add an entry or import your initial CSV registry.
                </Alert>
              )}
            </>
          )}
        </>
      )}
      {tab === 1 && (
        <Stack spacing={2}>
          <Typography variant="h6">Financial overview</Typography>
          <Stack direction="row" spacing={2} flexWrap="wrap">
            <TextField
              type="month"
              label="Billing month"
              slotProps={{ inputLabel: { shrink: true } }}
              value={costPeriod}
              onChange={(e) => setCostPeriod(e.target.value)}
            />
            <Button onClick={() => setCostPeriod(new Date().toISOString().slice(0, 7))}>
              Current month
            </Button>
            <Button onClick={() => setCostPeriod("")}>Latest closed month</Button>
          </Stack>
          <Typography color="text.secondary">
            Latest common complete closed month: {costs?.period || "Not available"}. Amounts remain
            separated by currency.
          </Typography>
          {costs?.warning && <Alert severity="info">{costs.warning}</Alert>}
          {costs?.totals.map((t) => (
            <Typography key={t.currency} variant="h5">
              {t.currency} {t.amount}
            </Typography>
          ))}
          <CostRows value={costs} />
          {canAdmin && (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack spacing={2}>
                <Typography variant="h6">Publish billing snapshot</Typography>
                <Typography>
                  Complete snapshot replaces the same scope/month. Closed periods require an
                  explicit correction and reason.
                </Typography>
                {(["scope", "period", "asOf", "reason"] as const).map((k) =>
                  field(k, billing[k], (v) => setBilling({ ...billing, [k]: v })),
                )}
                {(["closed", "complete", "correction", "confirmed"] as const).map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={billing[k]}
                      onChange={(e) => setBilling({ ...billing, [k]: e.target.checked })}
                    />{" "}
                    {k}
                  </label>
                ))}
                {field(
                  "Billing CSV",
                  billing.text,
                  (v) => setBilling({ ...billing, text: v }),
                  undefined,
                  true,
                )}
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await aigoRequest("/costs/snapshots", "POST", billing);
                      await load();
                      setNotice("Billing snapshot published");
                    })
                  }
                >
                  Publish costs
                </Button>
                {field("Allocation rule (JSON)", rule, setRule, undefined, true)}
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await aigoRequest("/costs/rules", "POST", JSON.parse(rule));
                      setNotice("Rule saved; republish affected billing snapshots to apply it");
                    })
                  }
                >
                  Save allocation rule
                </Button>
              </Stack>
            </Paper>
          )}
        </Stack>
      )}
      {tab === 2 && canAdmin && (
        <Stack spacing={3}>
          <Typography variant="h6">Source connections</Typography>
          <Typography>
            Collectors only read external systems. Demo connections generate labelled sample
            evidence.
          </Typography>
          {connections.map((c) => (
            <Paper key={c.id} variant="outlined" sx={{ p: 2 }}>
              <Typography>
                {c.name} · {c.provider} · {c.mode} · {c.enabled ? "Enabled" : "Disabled"} · every{" "}
                {c.intervalMinutes} minutes
              </Typography>
              <Typography color="text.secondary">
                {c.baseUrl} · credential {c.hasCredential ? "stored" : "not set"}
              </Typography>
              <Stack direction="row" gap={1}>
                <Button
                  onClick={() => {
                    setConnectionEdit(c.id);
                    setConnectionRevision(c.revision);
                    setConnectionDraft({
                      ...emptyConnection,
                      ...Object.fromEntries(
                        Object.keys(emptyConnection)
                          .filter((k) => k in c)
                          .map((k) => [k, c[k as keyof Connection]]),
                      ),
                      token: "",
                      changeReason: "",
                    });
                  }}
                >
                  Edit connection
                </Button>
                <Button
                  disabled={busy || !c.enabled}
                  onClick={() =>
                    void run(async () => {
                      const job = await aigoRequest<{ jobId: string }>(
                        "/connections/" + c.id + "/collect",
                        "POST",
                      );
                      setNotice("Collection queued: " + job.jobId);
                    })
                  }
                >
                  Collect now
                </Button>
              </Stack>
            </Paper>
          ))}
          <Button
            onClick={() => {
              setConnectionEdit("new");
              setConnectionRevision(undefined);
              setConnectionDraft(emptyConnection);
            }}
          >
            Add connection
          </Button>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Bind a source object to an AI ID</Typography>
              {field(
                "AI ID",
                mapping.aiId,
                (v) => setMapping({ ...mapping, aiId: v }),
                entries.map((e) => e.aiId),
              )}
              {field(
                "Connection",
                mapping.connectionId,
                (v) => setMapping({ ...mapping, connectionId: v }),
                connections.map((c) => c.id),
              )}
              {field(
                "Native ID (repository, project, space or resource ID)",
                mapping.nativeId,
                (v) => setMapping({ ...mapping, nativeId: v }),
              )}
              {field("Mapping reason", mapping.reason, (v) =>
                setMapping({ ...mapping, reason: v }),
              )}
              <Button
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await aigoRequest("/mappings", "POST", mapping);
                    await load();
                    setNotice("Mapping created");
                  })
                }
              >
                Bind source object
              </Button>
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Initial registry import</Typography>
              <Typography>
                Upload a CSV exported from SharePoint. Review before committing; later edits live in
                this registry.
              </Typography>
              <input
                aria-label="Registry CSV"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    void file.text().then((text) => {
                      setCsv(text);
                      setPreview(null);
                    });
                }}
              />
              {field("Registry CSV", csv, setCsv, undefined, true)}
              <Button
                disabled={busy || !csv}
                onClick={() =>
                  void run(async () =>
                    setPreview(
                      await aigoRequest("/imports/preview", "POST", { text: csv, format: "csv" }),
                    ),
                  )
                }
              >
                Preview import
              </Button>
              {preview && (
                <>
                  <JsonView value={preview.preview} />
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const r = await aigoRequest<{ count: number }>(
                          "/imports/" + preview.id + "/commit",
                          "POST",
                        );
                        setPreview(null);
                        await load();
                        setNotice(String(r.count) + " registry entries imported");
                      })
                    }
                  >
                    Commit reviewed import
                  </Button>
                </>
              )}
            </Stack>
          </Paper>
          <Typography variant="h6">Recent collection runs</Typography>
          <JsonView value={runs.slice(0, 20)} />
        </Stack>
      )}
      {tab === (canAdmin ? 3 : 2) && (
        <Stack spacing={2}>
          <Typography variant="h6">Ask AIGO</Typography>
          <Typography>
            Answers use read-only tools under your existing permissions. Model configuration is
            required on the server.
          </Typography>
          {field("Your question", question, setQuestion, undefined, true)}
          <Button
            disabled={busy || !question.trim()}
            onClick={() =>
              void run(async () =>
                setAnswer(await aigoRequest("/chat", "POST", { message: question })),
              )
            }
          >
            Ask
          </Button>
          {answer && (
            <>
              <Paper variant="outlined" sx={{ p: 3, whiteSpace: "pre-wrap" }}>
                {answer.answer}
              </Paper>
              <Typography>Tool evidence and retrieval provenance</Typography>
              <JsonView value={answer.references} />
            </>
          )}
        </Stack>
      )}
      <StandardModal
        isOpen={editing}
        onClose={() => setEditing(false)}
        title={selected ? "Edit " + selected.aiId : "Add registry entry"}
        description="AI IDs remain permanent. Registry edits require a reason."
        isSubmitting={busy}
        onSubmit={() =>
          void run(async () => {
            const result = await aigoRequest<Entry>(
              selected ? "/entries/" + selected.aiId : "/entries",
              selected ? "PATCH" : "POST",
              draft,
              selected?.revision,
            );
            setEditing(false);
            navigate("/aigo/" + result.aiId);
            await load();
          })
        }
      >
        <Stack spacing={2}>
          {(["name", "purpose", "businessOwner", "changeReason"] as const).map((k) =>
            field(k, draft[k], (v) => setDraft({ ...draft, [k]: v }), undefined, k === "purpose"),
          )}
          <PairEditor
            label="Source link"
            value={draft.metadata.links}
            onChange={(links) => setDraft({ ...draft, metadata: { ...draft.metadata, links } })}
          />
          <PairEditor
            label="External identifier"
            value={draft.metadata.externalIdentifiers || {}}
            onChange={(externalIdentifiers) =>
              setDraft({ ...draft, metadata: { ...draft.metadata, externalIdentifiers } })
            }
          />
          {(Object.keys(emptyMeta) as (keyof Meta)[])
            .filter((k) => k !== "links" && k !== "externalIdentifiers")
            .map((k) =>
              field(
                k,
                String(draft.metadata[k]),
                (v) => setDraft({ ...draft, metadata: { ...draft.metadata, [k]: v } }),
                k === "recordType"
                  ? ["USE_CASE", "AI_TOOL"]
                  : k === "internalRisk"
                    ? ["Pending", "Low", "Medium", "High", "Critical"]
                    : k === "phase"
                      ? ["Idea", "Assessment", "Pilot", "Paused"]
                      : undefined,
              ),
            )}
        </Stack>
      </StandardModal>
      <StandardModal
        isOpen={connectionEdit !== null}
        onClose={() => setConnectionEdit(null)}
        title="Source connection"
        description="Use the provider API origin. Native object identifiers are configured in mappings."
        isSubmitting={busy}
        onSubmit={() =>
          void run(async () => {
            const { token, clientSecret, ...safe } = connectionDraft;
            const body = {
              ...safe,
              ...(token ? { token } : {}),
              ...(clientSecret ? { clientSecret } : {}),
            };
            await aigoRequest(
              connectionEdit === "new" ? "/connections" : "/connections/" + connectionEdit,
              connectionEdit === "new" ? "POST" : "PATCH",
              body,
              connectionRevision,
            );
            setConnectionEdit(null);
            await load();
          })
        }
      >
        <Stack spacing={2}>
          {(
            [
              "name",
              "provider",
              "baseUrl",
              "scope",
              "username",
              "aiIdField",
              "clientId",
              "tenantId",
              "mode",
              "changeReason",
            ] as const
          ).map((k) =>
            field(
              k,
              connectionDraft[k],
              (v) => setConnectionDraft({ ...connectionDraft, [k]: v }),
              k === "provider"
                ? ["github", "gitlab", "jira", "devops", "confluence", "azure", "azure-cost"]
                : k === "mode"
                  ? ["demo", "live"]
                  : undefined,
            ),
          )}
          <TextField
            label="Azure client secret (optional, leave blank to retain)"
            type="password"
            value={connectionDraft.clientSecret}
            onChange={(e) =>
              setConnectionDraft({ ...connectionDraft, clientSecret: e.target.value })
            }
          />
          <TextField
            label="Credential (leave blank to retain)"
            type="password"
            value={connectionDraft.token}
            onChange={(e) => setConnectionDraft({ ...connectionDraft, token: e.target.value })}
          />
          {(["intervalMinutes", "staleHours"] as const).map((k) => (
            <TextField
              key={k}
              type="number"
              label={k}
              value={connectionDraft[k]}
              onChange={(e) =>
                setConnectionDraft({ ...connectionDraft, [k]: Number(e.target.value) })
              }
            />
          ))}
          <label>
            <input
              type="checkbox"
              checked={connectionDraft.enabled}
              onChange={(e) =>
                setConnectionDraft({ ...connectionDraft, enabled: e.target.checked })
              }
            />{" "}
            Enable scheduled collection
          </label>
        </Stack>
      </StandardModal>
    </Stack>
  );
}
