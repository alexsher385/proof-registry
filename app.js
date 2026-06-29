const RECORDS_KEY = "proof-registry.records.v2";
const AGREEMENTS_KEY = "proof-registry.agreements.v1";
const SUPABASE_URL = "https://srwrotrzfmawrodxqpsw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_w4v4UtyiPrd0ya3UBl3Jig_8A1S8r7U";

const recordForm = document.querySelector("#recordForm");
const agreementForm = document.querySelector("#agreementForm");
const authStatus = document.querySelector("#authStatus");
const loginGoogle = document.querySelector("#loginGoogle");
const logoutButton = document.querySelector("#logoutButton");
const verifyFile = document.querySelector("#verifyFile");
const verifyButton = document.querySelector("#verifyButton");
const verifyResult = document.querySelector("#verifyResult");
const searchQuery = document.querySelector("#searchQuery");
const searchButton = document.querySelector("#searchButton");
const pendingList = document.querySelector("#pendingList");
const registryList = document.querySelector("#registryList");
const pendingTemplate = document.querySelector("#pendingTemplate");
const recordTemplate = document.querySelector("#recordTemplate");
const clearRegistry = document.querySelector("#clearRegistry");
const supabaseClient = window.supabase?.createClient
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

async function refreshAuthState() {
  if (!supabaseClient) {
    authStatus.textContent = "Auth недоступен";
    loginGoogle.disabled = true;
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  const user = data.session?.user;

  if (!user) {
    authStatus.textContent = "Гость";
    loginGoogle.classList.remove("hidden");
    logoutButton.classList.add("hidden");
    return;
  }

  authStatus.textContent = user.email || user.user_metadata?.name || "Вошел";
  loginGoogle.classList.add("hidden");
  logoutButton.classList.remove("hidden");
}

async function signInWithGoogle() {
  if (!supabaseClient) return;

  await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.href.split("#")[0]
    }
  });
}

async function signOut() {
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut();
  await refreshAuthState();
}

loginGoogle.addEventListener("click", signInWithGoogle);
logoutButton.addEventListener("click", signOut);

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange(() => {
    refreshAuthState();
  });
}

function loadItems(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function saveItems(key, items) {
  localStorage.setItem(key, JSON.stringify(items));
}

function loadRecords() {
  return loadItems(RECORDS_KEY);
}

function saveRecords(records) {
  saveItems(RECORDS_KEY, records);
}

function loadAgreements() {
  return loadItems(AGREEMENTS_KEY);
}

function saveAgreements(agreements) {
  saveItems(AGREEMENTS_KEY, agreements);
}

async function sha256(file) {
  const buffer = await file.arrayBuffer();
  const digest = window.crypto?.subtle
    ? new Uint8Array(await window.crypto.subtle.digest("SHA-256", buffer))
    : sha256Bytes(new Uint8Array(buffer));

  return [...digest]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function sha256Bytes(bytes) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const constants = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const bitLength = bytes.length * 8;
  const withPadding = new Uint8Array((((bytes.length + 9 + 63) >> 6) << 6));
  withPadding.set(bytes);
  withPadding[bytes.length] = 0x80;

  const view = new DataView(withPadding.buffer);
  view.setUint32(withPadding.length - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(withPadding.length - 4, bitLength >>> 0);

  for (let offset = 0; offset < withPadding.length; offset += 64) {
    const words = new Uint32Array(64);
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4);
    }
    for (let index = 16; index < 64; index += 1) {
      const s0 = rightRotate(words[index - 15], 7) ^ rightRotate(words[index - 15], 18) ^ (words[index - 15] >>> 3);
      const s1 = rightRotate(words[index - 2], 17) ^ rightRotate(words[index - 2], 19) ^ (words[index - 2] >>> 10);
      words[index] = (words[index - 16] + s0 + words[index - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = hash;
    for (let index = 0; index < 64; index += 1) {
      const s1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + constants[index] + words[index]) >>> 0;
      const s0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  const output = new Uint8Array(32);
  const outputView = new DataView(output.buffer);
  hash.forEach((value, index) => outputView.setUint32(index * 4, value));
  return output;
}

function shortHash(value, length = 14) {
  return `${value.slice(0, length)}...${value.slice(-8)}`;
}

function hashCopyButton(hash) {
  return `<button class="copy-inline" type="button" data-copy="${hash}">Копировать хеш</button>`;
}

async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    if (!button) return;
    const original = button.textContent;
    button.textContent = "Скопировано";
    window.setTimeout(() => {
      button.textContent = original;
    }, 1400);
  } catch {
    if (button) button.textContent = "Не скопировано";
  }
}

function makeId(prefix = "rec") {
  const uuid = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`;
  return `${prefix}_${uuid.slice(0, 8)}_${Date.now().toString(36)}`;
}

function makeAnchor(hash, createdAt) {
  const seed = `${hash}:${createdAt}:two-party-anchor`;
  let acc = 0;
  for (let index = 0; index < seed.length; index += 1) {
    acc = (acc * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return `ots-demo-${acc.toString(16).padStart(8, "0")}`;
}

function buildRecord({ title, owner, type, note, fileName, fileSize, hash, expiresAt = null, approvals = [] }) {
  const createdAt = new Date().toISOString();
  return {
    id: makeId("rec"),
    title,
    owner,
    type,
    expiresAt,
    note,
    fileName,
    fileSize,
    hash,
    status: "active",
    createdAt,
    updatedAt: createdAt,
    anchor: makeAnchor(hash, createdAt),
    approvals
  };
}

function makeDemoSignature(partyName, hash, approvedAt) {
  return `sig-demo-${shortHash(sha256BytesFromString(`${partyName}:${hash}:${approvedAt}`), 12)}`;
}

function sha256BytesFromString(value) {
  const bytes = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index += 1) {
    bytes[index] = value.charCodeAt(index) & 0xff;
  }
  return [...sha256Bytes(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function statusLabel(status) {
  return {
    active: "active",
    superseded: "superseded",
    revoked: "revoked",
    rejected: "rejected"
  }[status] || status;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function getStatusClass(record) {
  if (record.status !== "active") return record.status;
  if (record.expiresAt && new Date(record.expiresAt) < new Date()) return "superseded";
  return "active";
}

function getEffectiveStatus(record) {
  if (record.status !== "active") return record.status;
  if (record.expiresAt && new Date(record.expiresAt) < new Date()) return "expired";
  return "active";
}

function renderPending() {
  const agreements = loadAgreements().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  pendingList.innerHTML = "";

  if (!agreements.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Нет договоров в ожидании. Создайте договор выше, затем подпишите его двумя сторонами.";
    pendingList.append(empty);
    return;
  }

  for (const agreement of agreements) {
    const node = pendingTemplate.content.firstElementChild.cloneNode(true);
    const partyA = agreement.parties[0];
    const partyB = agreement.parties[1];

    node.querySelector(".record-title").textContent = agreement.title;
    node.querySelector(".record-meta").textContent =
      `${partyA.name} + ${partyB.name} · создано ${formatDate(agreement.createdAt)}`;
    node.querySelector(".draft-id").textContent = agreement.id;
    node.querySelector(".hash").textContent = agreement.hash;
    node.querySelector(".copy-hash").addEventListener("click", (event) => {
      copyText(agreement.hash, event.currentTarget);
    });
    node.querySelector(".note").textContent = agreement.note || "Контекст не добавлен.";

    fillApproval(node.querySelector(".party-a-step"), partyA);
    fillApproval(node.querySelector(".party-b-step"), partyB);

    const signA = node.querySelector(".sign-a");
    const signB = node.querySelector(".sign-b");
    signA.textContent = partyA.approvedAt ? `${partyA.name} подписал` : `Подписать: ${partyA.name}`;
    signB.textContent = partyB.approvedAt ? `${partyB.name} подписал` : `Подписать: ${partyB.name}`;
    signA.disabled = Boolean(partyA.approvedAt);
    signB.disabled = Boolean(partyB.approvedAt);

    signA.addEventListener("click", () => approveAgreement(agreement.id, 0));
    signB.addEventListener("click", () => approveAgreement(agreement.id, 1));
    node.querySelector(".reject").addEventListener("click", () => rejectAgreement(agreement.id));

    pendingList.append(node);
  }
}

function fillApproval(node, party) {
  node.classList.toggle("approved", Boolean(party.approvedAt));
  node.querySelector("strong").textContent = party.name;
  node.querySelector("small").textContent = party.approvedAt
    ? `подписал ${formatDate(party.approvedAt)}`
    : "ожидает подпись";
}

function approveAgreement(id, partyIndex) {
  const agreements = loadAgreements();
  const agreement = agreements.find((item) => item.id === id);
  if (!agreement || agreement.parties[partyIndex].approvedAt) return;

  const approvedAt = new Date().toISOString();
  const party = agreement.parties[partyIndex];
  party.approvedAt = approvedAt;
  party.signedHash = agreement.hash;
  party.signature = makeDemoSignature(party.name, agreement.hash, approvedAt);
  agreement.updatedAt = approvedAt;

  const allApproved = agreement.parties.every((item) => item.approvedAt && item.signedHash === agreement.hash);
  if (allApproved) {
    finalizeAgreement(agreement);
    saveAgreements(agreements.filter((item) => item.id !== id));
  } else {
    saveAgreements(agreements);
  }

  renderAll();
}

function rejectAgreement(id) {
  saveAgreements(loadAgreements().filter((agreement) => agreement.id !== id));
  renderAll();
}

function finalizeAgreement(agreement) {
  const record = buildRecord({
    sourceDraftId: agreement.id,
    title: agreement.title,
    owner: `${agreement.parties[0].name} + ${agreement.parties[1].name}`,
    type: "contract",
    note: agreement.note,
    fileName: agreement.fileName,
    fileSize: agreement.fileSize,
    hash: agreement.hash,
    approvals: agreement.parties.map((party) => ({
      party: party.name,
      signedHash: party.signedHash,
      approvedAt: party.approvedAt,
      signature: party.signature
    }))
  });
  record.sourceDraftId = agreement.id;

  const records = loadRecords();
  records.push(record);
  saveRecords(records);
}

function renderRecords() {
  const records = loadRecords().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  registryList.innerHTML = "";

  if (!records.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Финальных записей пока нет. Договор появится здесь только после двух подписей.";
    registryList.append(empty);
    return;
  }

  for (const record of records) {
    const node = recordTemplate.content.firstElementChild.cloneNode(true);
    const statusClass = getStatusClass(record);
    const effectiveStatus = getEffectiveStatus(record);
    const isContractWithApprovals = record.type === "contract" && record.approvals?.length;

    node.querySelector(".record-title").textContent = record.title;
    node.querySelector(".record-meta").textContent =
      isContractWithApprovals
        ? `стороны скрыты · подписано ${record.approvals.length}/2 · зафиксировано ${formatDate(record.createdAt)}`
        : `${record.owner} · ${record.type} · зафиксировано ${formatDate(record.createdAt)}`;
    node.querySelector(".status").textContent = statusLabel(effectiveStatus);
    node.querySelector(".status").classList.add(statusClass);
    node.querySelector(".record-id").textContent = record.id;
    node.querySelector(".hash").textContent = record.hash;
    node.querySelector(".copy-hash").addEventListener("click", (event) => {
      copyText(record.hash, event.currentTarget);
    });
    node.querySelector(".anchor").textContent = record.anchor;
    node.querySelector(".note").textContent = record.note || "Описание не добавлено.";
    node.querySelector(".signature-summary").innerHTML = renderApprovalSummary(record);

    node.querySelector(".mark-active").addEventListener("click", () => updateStatus(record.id, "active"));
    node.querySelector(".mark-superseded").addEventListener("click", () => updateStatus(record.id, "superseded"));
    node.querySelector(".mark-revoked").addEventListener("click", () => updateStatus(record.id, "revoked"));
    node.querySelector(".export-proof").addEventListener("click", () => exportProof(record));

    registryList.append(node);
  }
}

function renderApprovalSummary(record) {
  if (!record.approvals?.length) return "";

  return `
    <div class="approval-summary">
      <div>
        <strong>Публичный режим</strong>
        <span>Стороны договора скрыты. Доступны только факт подписания ${record.approvals.length}/2, хеш, статус и anchor.</span>
      </div>
      ${record.approvals.map((approval, index) => `
        <div>
          <strong>Сторона ${index + 1}</strong>
          <span>${formatDate(approval.approvedAt)} · ${approval.signature}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function updateStatus(id, status) {
  const records = loadRecords().map((record) => (
    record.id === id ? { ...record, status, updatedAt: new Date().toISOString() } : record
  ));
  saveRecords(records);
  renderRecords();
}

function exportProof(record) {
  const proof = {
    proof_version: "two-party-demo-1",
    record,
    verification: {
      hash_algorithm: "SHA-256",
      rule: "Final anchor exists only after all required approvals signed the same document hash.",
      required_approvals: record.approvals?.map((approval) => approval.party) || [],
      anchor_type: "simulated-opentimestamps",
      warning: "Demo proof. In production signatures and blockchain anchor would be independently verifiable."
    }
  };
  const blob = new Blob([JSON.stringify(proof, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${record.id}.proof.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function setResult(kind, html) {
  verifyResult.className = `result ${kind}`;
  verifyResult.innerHTML = html;
}

verifyResult.addEventListener("click", (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  copyText(button.dataset.copy, button);
});

function normalizeQuery(value) {
  return value.trim().toLowerCase().replace(/^sha256:/, "");
}

function publicRecordHtml(record) {
  const effectiveStatus = getEffectiveStatus(record);
  const signatures = record.approvals?.length ? `${record.approvals.length}/2` : "нет";
  const parties = record.approvals?.length ? "скрыты в публичном режиме" : record.owner;

  return `
    Публичная запись найдена: <strong>${record.title}</strong><br>
    Тип: <strong>${record.type}</strong><br>
    Статус: <strong>${statusLabel(effectiveStatus)}</strong><br>
    Стороны: <strong>${parties}</strong><br>
    Подписей: <strong>${signatures}</strong><br>
    Зафиксировано: <strong>${formatDate(record.createdAt)}</strong><br>
    Proof ID: <code>${record.id}</code><br>
    SHA-256: <code>${record.hash}</code><br>
    ${hashCopyButton(record.hash)}<br>
    Anchor: <code>${record.anchor}</code>
  `;
}

function publicPendingHtml(agreement) {
  const approved = agreement.parties.filter((party) => party.approvedAt).length;

  return `
    Найден договор в ожидании: <strong>${agreement.title}</strong><br>
    Статус: <strong>pending</strong><br>
    Стороны: <strong>скрыты в публичном режиме</strong><br>
    Подписей: <strong>${approved}/2</strong><br>
    Создано: <strong>${formatDate(agreement.createdAt)}</strong><br>
    Draft ID: <code>${agreement.id}</code><br>
    SHA-256: <code>${agreement.hash}</code><br>
    ${hashCopyButton(agreement.hash)}<br>
    Anchor: <strong>еще не создан</strong>
  `;
}

function findByPublicQuery(query) {
  const normalized = normalizeQuery(query);
  if (!normalized) return null;

  const record = loadRecords().find((item) => (
    item.id.toLowerCase() === normalized ||
    item.hash.toLowerCase() === normalized
  ));
  if (record) return { kind: "record", item: record };

  const agreement = loadAgreements().find((item) => (
    item.id.toLowerCase() === normalized ||
    item.hash.toLowerCase() === normalized
  ));
  if (agreement) return { kind: "pending", item: agreement };

  return null;
}

recordForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = document.querySelector("#recordFile").files[0];
  if (!file) return;

  const hash = await sha256(file);
  const record = buildRecord({
    title: document.querySelector("#recordTitle").value.trim(),
    owner: document.querySelector("#recordOwner").value.trim(),
    type: document.querySelector("#recordType").value,
    expiresAt: document.querySelector("#recordExpires").value || null,
    note: document.querySelector("#recordNote").value.trim(),
    fileName: file.name,
    fileSize: file.size,
    hash
  });

  const records = loadRecords();
  records.push(record);
  saveRecords(records);
  recordForm.reset();
  renderAll();
  setResult("success", `
    Запись создана сразу: <strong>${record.id}</strong><br>
    Полный SHA-256 хеш:<br>
    <code>${hash}</code><br>
    ${hashCopyButton(hash)}<br>
    Anchor: <code>${record.anchor}</code>
  `);
});

agreementForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = document.querySelector("#agreementFile").files[0];
  if (!file) return;

  const createdAt = new Date().toISOString();
  const hash = await sha256(file);
  const agreement = {
    id: makeId("draft"),
    title: document.querySelector("#agreementTitle").value.trim(),
    note: document.querySelector("#agreementNote").value.trim(),
    fileName: file.name,
    fileSize: file.size,
    hash,
    createdAt,
    updatedAt: createdAt,
    parties: [
      { name: document.querySelector("#partyA").value.trim(), approvedAt: null, signedHash: null, signature: null },
      { name: document.querySelector("#partyB").value.trim(), approvedAt: null, signedHash: null, signature: null }
    ]
  };

  const agreements = loadAgreements();
  agreements.push(agreement);
  saveAgreements(agreements);
  agreementForm.reset();
  renderAll();
  setResult("warning", `
    Договор ожидает подписи 2/2. Пока anchor не создан.<br>
    Draft ID: <code>${agreement.id}</code><br>
    Полный SHA-256 хеш:<br>
    <code>${hash}</code><br>
    ${hashCopyButton(hash)}
  `);
});

verifyButton.addEventListener("click", async () => {
  const file = verifyFile.files[0];
  if (!file) {
    setResult("warning", "Сначала выберите файл для проверки.");
    return;
  }

  const hash = await sha256(file);
  const matches = loadRecords().filter((record) => record.hash === hash);

  if (!matches.length) {
    const pending = loadAgreements().find((agreement) => agreement.hash === hash);
    if (pending) {
      setResult("warning", `Файл найден, но еще не зафиксирован.<br>Договор ожидает подписи: <strong>${pending.title}</strong><br>Draft ID: <code>${pending.id}</code>`);
      return;
    }

    setResult("error", `Совпадений нет.<br>SHA-256 проверенного файла:<br><code>${hash}</code><br>${hashCopyButton(hash)}`);
    return;
  }

  const activeMatch = matches.find((record) => getEffectiveStatus(record) === "active");
  const record = activeMatch || matches[0];
  const effectiveStatus = getEffectiveStatus(record);
  const kind = effectiveStatus === "active" ? "success" : "warning";

  setResult(kind, `
    Найдена финальная запись: <strong>${record.title}</strong><br>
    Стороны: <strong>${record.approvals?.length ? "скрыты в публичном режиме" : record.owner}</strong><br>
    Статус: <strong>${statusLabel(effectiveStatus)}</strong><br>
    Зафиксировано: <strong>${formatDate(record.createdAt)}</strong><br>
    Подписей: <strong>${record.approvals?.length || 0}/2</strong><br>
    Proof ID: <code>${record.id}</code><br>
    Anchor: <code>${record.anchor}</code>
  `);
});

searchButton.addEventListener("click", () => {
  const query = searchQuery.value;
  const found = findByPublicQuery(query);

  if (!normalizeQuery(query)) {
    setResult("warning", "Введите Proof ID, Draft ID или полный SHA-256 хеш.");
    return;
  }

  if (!found) {
    setResult("error", `Публичная запись не найдена.<br>Запрос: <code>${query.trim()}</code>`);
    return;
  }

  if (found.kind === "pending") {
    setResult("warning", publicPendingHtml(found.item));
    return;
  }

  const status = getEffectiveStatus(found.item);
  setResult(status === "active" ? "success" : "warning", publicRecordHtml(found.item));
});

clearRegistry.addEventListener("click", () => {
  localStorage.removeItem(RECORDS_KEY);
  localStorage.removeItem(AGREEMENTS_KEY);
  renderAll();
  setResult("empty", "Демо очищено. Можно начать заново.");
});

function renderAll() {
  renderPending();
  renderRecords();
}

refreshAuthState();
renderAll();
