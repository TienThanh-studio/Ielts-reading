/* Simple IELTS For Everyone — Vanilla demo
   Storage: localStorage
   NOTE: Không an toàn để dùng thật (mật khẩu lưu localStorage).
*/

const API_BASE = "http://localhost:3000";
const API = {
  register: `${API_BASE}/api/auth/register`,
  login: `${API_BASE}/api/auth/login`,
  me: `${API_BASE}/api/auth/me`,
};

// ===== AUTH via backend (JWT) =====
const TOKEN_KEY = "sif_token";
const USER_KEY = "sif_user";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
function setToken(t) {
  localStorage.setItem(TOKEN_KEY, t);
}
function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function apiPost(url, body) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || "Request failed");
  return data;
}

async function apiMe() {
  const token = getToken();
  if (!token) return null;
  const r = await fetch(API.me, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const data = await r.json();
  return data.user;
}

const S = {
  users: "sif_users",
  session: "sif_session",
  tests: "sif_tests",
  results: "sif_results",
};

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
};

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normAnswer(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function setMsg(node, text, type = "ok") {
  if (!node) return;
  node.hidden = !text;
  node.textContent = text || "";
  node.className = `msg ${type === "err" ? "err" : "ok"}`;
}

function seedIfEmpty() {
  const users = load(S.users, []);
  if (!users.some(u => u.email === "admin@sif.local")) {
    users.push({
      id: uid("u"),
      name: "Admin",
      email: "admin@sif.local",
      password: "admin123",
      role: "admin",
      createdAt: Date.now(),
    });
    save(S.users, users);
  }

  const tests = load(S.tests, []);
  if (tests.length === 0) {
    const admin = load(S.users, []).find(u => u.email === "admin@sif.local");
    tests.push({
      id: uid("t"),
      title: "Sample Reading — Renewable Energy (Demo)",
      passage:
`Renewable energy is derived from natural processes that are replenished constantly.
Examples include sunlight, wind, rain, tides, waves, and geothermal heat.
In recent years, the cost of solar and wind power has decreased significantly...`,
      questions: [
        { id: uid("q"), prompt: "Renewable energy is replenished from what?", answer: "natural processes" },
        { id: uid("q"), prompt: "Give one example of renewable energy mentioned.", answer: "sunlight" },
        { id: uid("q"), prompt: "What has decreased significantly in recent years?", answer: "the cost of solar and wind power" },
      ],
      createdBy: admin?.id || null,
      updatedAt: Date.now(),
    });
    save(S.tests, tests);
  }

  const results = load(S.results, []);
  if (!Array.isArray(results)) save(S.results, []);
}

function getSessionUser() {
  const sess = load(S.session, null);
  if (!sess?.userId) return null;
  const users = load(S.users, []);
  return users.find(u => u.id === sess.userId) || null;
}

function setSession(user) {
  save(S.session, { userId: user.id, at: Date.now() });
}

function clearSession() {
  localStorage.removeItem(S.session);
}

function showView(name) {
  const auth = $("#viewAuth");
  const app = $("#viewApp");

  const isAuth = name === "auth";
  auth.hidden = !isAuth;
  auth.setAttribute("aria-hidden", String(!isAuth));

  app.hidden = isAuth;
  app.setAttribute("aria-hidden", String(isAuth));
}

function renderTopActions(user) {
  const box = $("#topActions");
  box.innerHTML = "";

  if (!user) return;

  const pill = el("span", "pill");
  pill.textContent = `${user.name} • ${user.role}`;
  box.appendChild(pill);

  const btn = el("button", "btn");
  btn.textContent = "Đăng xuất";
  btn.onclick = () => {
    clearSession();
    state.activeTestId = null;
    showView("auth");
    renderTopActions(null);
  };
  box.appendChild(btn);
}

function authInit() {
  const tabLogin = $("#tabLogin");
  const tabRegister = $("#tabRegister");
  const formLogin = $("#formLogin");
  const formRegister = $("#formRegister");
  const authMsg = $("#authMsg");

  function setTab(which) {
    const isLogin = which === "login";
    tabLogin.classList.toggle("active", isLogin);
    tabRegister.classList.toggle("active", !isLogin);
    tabLogin.setAttribute("aria-selected", String(isLogin));
    tabRegister.setAttribute("aria-selected", String(!isLogin));
    formLogin.hidden = !isLogin;
    formRegister.hidden = isLogin;
    setMsg(authMsg, "", "ok");
  }

  tabLogin.onclick = () => setTab("login");
  tabRegister.onclick = () => setTab("register");

  formRegister.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(formRegister);
    const name = String(fd.get("name") || "").trim();
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");

    if (!name || !email || password.length < 6) {
      setMsg(authMsg, "Vui lòng nhập đủ thông tin. Mật khẩu tối thiểu 6 ký tự.", "err");
      return;
    }

    const users = load(S.users, []);
    if (users.some(u => u.email === email)) {
      setMsg(authMsg, "Email này đã tồn tại. Hãy đăng nhập.", "err");
      return;
    }

    users.push({
      id: uid("u"),
      name,
      email,
      password,
      role: "user",
      createdAt: Date.now(),
    });
    save(S.users, users);

    setMsg(authMsg, "Đăng ký thành công! Bạn có thể đăng nhập ngay.", "ok");
    formRegister.reset();
    setTab("login");
  });

  formLogin.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(formLogin);
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");

    const users = load(S.users, []);
    const u = users.find(x => x.email === email && x.password === password);
    if (!u) {
      setMsg(authMsg, "Sai email hoặc mật khẩu.", "err");
      return;
    }

    setSession(u);
    setMsg(authMsg, "", "ok");
    formLogin.reset();

    // Enter app
    state.activeTestId = null;
    enterApp();
  });

  setTab("login");
}

const state = {
  activeTestId: null,
  draftAnswers: {}, // qid -> userAnswer
};

function enterApp() {
  const user = getSessionUser();
  if (!user) {
    showView("auth");
    renderTopActions(null);
    return;
  }
  showView("app");
  renderTopActions(user);
  $("#pillRole").textContent = user.role === "admin" ? "ADMIN" : "USER";

  $("#adminPanel").hidden = user.role !== "admin";
  renderTestsList();
  renderResultsList();
  renderTakePanel();
  if (user.role === "admin") renderAdminForm();
}

function renderTestsList() {
  const user = getSessionUser();
  const list = $("#testsList");
  list.innerHTML = "";

  const tests = load(S.tests, []);
  if (tests.length === 0) {
    list.appendChild(el("div", "empty")).textContent = "Chưa có đề nào.";
    return;
  }

  tests
    .slice()
    .sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0))
    .forEach(t => {
      const item = el("div", "item");
      const left = el("div");
      const h = el("h3");
      h.textContent = t.title;
      const p = el("p");
      p.textContent = `${t.questions?.length || 0} câu • cập nhật: ${new Date(t.updatedAt).toLocaleString()}`;
      left.appendChild(h);
      left.appendChild(p);

      const actions = el("div", "actions");

      const btnStart = el("button", "btn primary");
      btnStart.textContent = "Làm bài";
      btnStart.onclick = () => {
        state.activeTestId = t.id;
        state.draftAnswers = {};
        renderTakePanel();
      };
      actions.appendChild(btnStart);

      if (user?.role === "admin") {
        const btnEdit = el("button", "btn");
        btnEdit.textContent = "Sửa";
        btnEdit.onclick = () => {
          fillAdminForm(t.id);
          window.scrollTo({ top: 0, behavior: "smooth" });
        };
        actions.appendChild(btnEdit);

        const btnDel = el("button", "btn danger");
        btnDel.textContent = "Xoá";
        btnDel.onclick = () => {
          if (!confirm(`Xoá đề: "${t.title}"?`)) return;
          const next = load(S.tests, []).filter(x => x.id !== t.id);
          save(S.tests, next);

          // Also remove related results
          const resNext = load(S.results, []).filter(r => r.testId !== t.id);
          save(S.results, resNext);

          if (state.activeTestId === t.id) state.activeTestId = null;
          renderTestsList();
          renderResultsList();
          renderTakePanel();
          setMsg($("#adminMsg"), "Đã xoá đề.", "ok");
        };
        actions.appendChild(btnDel);
      }

      item.appendChild(left);
      item.appendChild(actions);
      list.appendChild(item);
    });
}

function renderResultsList() {
  const user = getSessionUser();
  const list = $("#resultsList");
  list.innerHTML = "";
  if (!user) return;

  const results = load(S.results, []).filter(r => r.userId === user.id);
  if (results.length === 0) {
    list.appendChild(el("div", "empty")).textContent = "Chưa có kết quả nào.";
    return;
  }

  const tests = load(S.tests, []);
  results
    .slice()
    .sort((a,b) => (b.submittedAt||0) - (a.submittedAt||0))
    .forEach(r => {
      const t = tests.find(x => x.id === r.testId);
      const item = el("div", "item");
      const left = el("div");
      const h = el("h3");
      h.textContent = t?.title || "(Đề đã bị xoá)";
      const p = el("p");
      p.textContent = `Điểm: ${r.score}/${r.total} • nộp: ${new Date(r.submittedAt).toLocaleString()}`;
      left.appendChild(h);
      left.appendChild(p);

      const actions = el("div", "actions");
      const btnView = el("button", "btn");
      btnView.textContent = "Xem lại";
      btnView.onclick = () => {
        if (!t) return alert("Đề này đã bị xoá.");
        state.activeTestId = t.id;
        // load answers back to view
        state.draftAnswers = r.answers || {};
        renderTakePanel({ readonlyReview: true, score: r.score, total: r.total, submittedAt: r.submittedAt });
      };
      actions.appendChild(btnView);

      item.appendChild(left);
      item.appendChild(actions);
      list.appendChild(item);
    });
}

function renderTakePanel(reviewMeta = null) {
  const wrap = $("#takeTestWrap");
  const empty = $("#takeTestEmpty");
  const takePassage = $("#takePassage");
  const takeForm = $("#takeForm");
  const testMeta = $("#testMeta");
  const scoreBox = $("#scoreBox");

  scoreBox.hidden = true;
  scoreBox.innerHTML = "";

  const tests = load(S.tests, []);
  const t = tests.find(x => x.id === state.activeTestId);

  if (!t) {
    wrap.hidden = true;
    empty.hidden = false;
    testMeta.textContent = "";
    takePassage.textContent = "";
    takeForm.innerHTML = "";
    return;
  }

  wrap.hidden = false;
  empty.hidden = true;

  testMeta.textContent = `${t.questions.length} câu`;

  // Passage
  takePassage.textContent = t.passage;

  // Questions
  takeForm.innerHTML = "";
  const readonly = !!reviewMeta?.readonlyReview;

  t.questions.forEach((q, idx) => {
    const box = el("div", "q");
    const title = el("div", "qtitle");
    title.textContent = `Q${idx + 1}. ${q.prompt}`;
    box.appendChild(title);

    const input = el("input");
    input.type = "text";
    input.placeholder = "Nhập đáp án...";
    input.value = state.draftAnswers[q.id] ?? "";
    input.disabled = readonly;
    input.oninput = () => {
      state.draftAnswers[q.id] = input.value;
    };

    box.appendChild(input);

    if (readonly) {
      const your = el("p");
      your.className = "muted small";
      const ok = normAnswer(state.draftAnswers[q.id]) === normAnswer(q.answer);
      your.textContent = `Đáp án đúng: ${q.answer} • Bạn trả lời: ${state.draftAnswers[q.id] || "(trống)"} • ${ok ? "✅ Đúng" : "❌ Sai"}`;
      box.appendChild(your);
    }

    takeForm.appendChild(box);
  });

  // Buttons
  $("#btnSubmitTest").disabled = readonly;

  $("#btnSubmitTest").onclick = () => submitTest(t);
  $("#btnBackToList").onclick = () => {
    state.activeTestId = null;
    state.draftAnswers = {};
    renderTakePanel();
  };

  if (readonly && reviewMeta) {
    scoreBox.hidden = false;
    scoreBox.innerHTML = `
      <div><strong>Kết quả xem lại:</strong> ${reviewMeta.score}/${reviewMeta.total}</div>
      <div class="muted small">Nộp lúc: ${new Date(reviewMeta.submittedAt).toLocaleString()}</div>
    `;
  }
}

function submitTest(test) {
  const user = getSessionUser();
  if (!user) return;

  const answers = state.draftAnswers || {};
  let score = 0;

  test.questions.forEach(q => {
    const ua = normAnswer(answers[q.id] ?? "");
    const ca = normAnswer(q.answer ?? "");
    if (ua && ua === ca) score += 1;
  });

  const total = test.questions.length;

  const results = load(S.results, []);
  results.push({
    id: uid("r"),
    userId: user.id,
    testId: test.id,
    score,
    total,
    submittedAt: Date.now(),
    answers: { ...answers },
  });
  save(S.results, results);

  const scoreBox = $("#scoreBox");
  scoreBox.hidden = false;
  scoreBox.innerHTML = `
    <div><strong>Điểm của bạn:</strong> ${score}/${total}</div>
    <div class="muted small">Tip: vào “Lịch sử kết quả” để xem lại đáp án đúng/sai.</div>
  `;

  renderResultsList();
}

function renderAdminForm() {
  const form = $("#testForm");
  const btnClear = $("#btnClearForm");
  const adminMsg = $("#adminMsg");

  btnClear.onclick = () => {
    form.reset();
    form.testId.value = "";
    setMsg(adminMsg, "Đã xoá form. Bạn có thể tạo đề mới.", "ok");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = getSessionUser();
    if (!user || user.role !== "admin") return;

    const fd = new FormData(form);
    const testId = String(fd.get("testId") || "");
    const title = String(fd.get("title") || "").trim();
    const passage = String(fd.get("passage") || "").trim();
    const questionsRaw = String(fd.get("questionsRaw") || "").trim();

    if (!title || !passage || !questionsRaw) {
      setMsg(adminMsg, "Vui lòng nhập đủ tiêu đề, passage và câu hỏi/đáp án.", "err");
      return;
    }

    const parsed = parseQuestions(questionsRaw);
    if (parsed.error) {
      setMsg(adminMsg, parsed.error, "err");
      return;
    }
    if (parsed.questions.length === 0) {
      setMsg(adminMsg, "Chưa có câu hỏi hợp lệ.", "err");
      return;
    }

    const tests = load(S.tests, []);

    if (testId) {
      const idx = tests.findIndex(t => t.id === testId);
      if (idx === -1) {
        setMsg(adminMsg, "Không tìm thấy đề để sửa. Hãy tạo đề mới.", "err");
        return;
      }
      tests[idx] = {
        ...tests[idx],
        title,
        passage,
        questions: parsed.questions,
        updatedAt: Date.now(),
      };
      save(S.tests, tests);
      setMsg(adminMsg, "Đã cập nhật đề.", "ok");
    } else {
      tests.push({
        id: uid("t"),
        title,
        passage,
        questions: parsed.questions,
        createdBy: user.id,
        updatedAt: Date.now(),
      });
      save(S.tests, tests);
      setMsg(adminMsg, "Đã tạo đề mới.", "ok");
      form.reset();
      form.testId.value = "";
    }

    renderTestsList();
  });
}

function fillAdminForm(testId) {
  const user = getSessionUser();
  if (!user || user.role !== "admin") return;

  const tests = load(S.tests, []);
  const t = tests.find(x => x.id === testId);
  if (!t) return;

  const form = $("#testForm");
  form.testId.value = t.id;
  form.title.value = t.title;
  form.passage.value = t.passage;
  form.questionsRaw.value = t.questions.map(q => `${q.prompt} | ${q.answer}`).join("\n");

  setMsg($("#adminMsg"), `Đang sửa đề: "${t.title}"`, "ok");
}

function parseQuestions(raw) {
  const lines = raw.split("\n").map(x => x.trim()).filter(Boolean);
  const questions = [];
  for (const line of lines) {
    const parts = line.split("|");
    if (parts.length < 2) {
      return { error: `Dòng không đúng format (thiếu "|"): "${line}"` };
    }
    const prompt = parts[0].trim();
    const answer = parts.slice(1).join("|").trim(); // allow "|" inside answer
    if (!prompt || !answer) continue;
    questions.push({ id: uid("q"), prompt, answer });
  }
  return { questions };
}

// Boot
seedIfEmpty();
authInit();

(function boot() {
  const user = getSessionUser();
  if (user) enterApp();
  else showView("auth");
})();





