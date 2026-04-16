const STORAGE_KEY = "sesemat-biotrack-v1";

const state = {
  students: [],
  attendance: [],
};

const refs = {
  studentForm: document.getElementById("studentForm"),
  attendanceForm: document.getElementById("attendanceForm"),
  studentTable: document.getElementById("studentTable"),
  stats: document.getElementById("stats"),
  riskList: document.getElementById("riskList"),
  scanResult: document.getElementById("scanResult"),
  trendChart: document.getElementById("trendChart"),
  seedDataBtn: document.getElementById("seedDataBtn"),
  copilotInput: document.getElementById("copilotInput"),
  askCopilotBtn: document.getElementById("askCopilotBtn"),
  copilotReply: document.getElementById("copilotReply"),
};

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    state.students = parsed.students || [];
    state.attendance = parsed.attendance || [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function attendanceRate(studentId) {
  const logs = state.attendance.filter((a) => a.studentId === studentId);
  if (!logs.length) return 0;
  const presentCount = logs.filter((a) => a.present).length;
  return Math.round((presentCount / logs.length) * 100);
}

function markStatus(rate) {
  if (rate >= 85) return { label: "Excellent", cls: "good" };
  if (rate >= 70) return { label: "Monitor", cls: "muted" };
  return { label: "At risk", cls: "bad" };
}

function registerStudent(evt) {
  evt.preventDefault();
  const student = {
    id: uid(),
    name: document.getElementById("studentName").value.trim(),
    className: document.getElementById("studentClass").value.trim(),
    biometricType: document.getElementById("biometricType").value,
    biometricCode: document.getElementById("biometricCode").value.trim(),
    createdAt: new Date().toISOString(),
  };

  const duplicate = state.students.find((s) => s.biometricCode === student.biometricCode);
  if (duplicate) {
    alert("Biometric code already exists.");
    return;
  }

  state.students.push(student);
  save();
  refs.studentForm.reset();
  render();
}

function scanAttendance(evt) {
  evt.preventDefault();
  const code = document.getElementById("scanCode").value.trim();
  const sessionType = document.getElementById("sessionType").value;
  const student = state.students.find((s) => s.biometricCode === code);

  if (!student) {
    refs.scanResult.textContent = "❌ Scan failed: biometric not recognized.";
    return;
  }

  const entry = {
    id: uid(),
    studentId: student.id,
    present: true,
    sessionType,
    timestamp: new Date().toISOString(),
  };

  state.attendance.push(entry);
  save();
  refs.attendanceForm.reset();
  refs.scanResult.textContent = `✅ ${student.name} (${student.className}) marked present for ${sessionType}.`;
  render();
}

function calculateInsights() {
  const totalStudents = state.students.length;
  const totalScans = state.attendance.length;
  const byClass = {};
  let overallRate = 0;

  state.students.forEach((s) => {
    const rate = attendanceRate(s.id);
    overallRate += rate;
    byClass[s.className] ??= [];
    byClass[s.className].push(rate);
  });

  const classAverages = Object.entries(byClass).map(([className, rates]) => ({
    className,
    avg: Math.round(rates.reduce((a, b) => a + b, 0) / rates.length),
  }));

  return {
    totalStudents,
    totalScans,
    averageAttendance: totalStudents ? Math.round(overallRate / totalStudents) : 0,
    classAverages,
    riskStudents: state.students
      .map((s) => ({ ...s, rate: attendanceRate(s.id) }))
      .filter((s) => s.rate < 70)
      .sort((a, b) => a.rate - b.rate),
  };
}

function drawChart(classAverages) {
  const canvas = refs.trendChart;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f1f5ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!classAverages.length) {
    ctx.fillStyle = "#5f6e8b";
    ctx.fillText("No analytics yet. Add students and scan attendance.", 20, 40);
    return;
  }

  const padding = 40;
  const barWidth = (canvas.width - padding * 2) / classAverages.length - 20;

  classAverages.forEach((row, i) => {
    const x = padding + i * (barWidth + 20);
    const h = (row.avg / 100) * (canvas.height - 90);
    const y = canvas.height - h - 40;

    ctx.fillStyle = "#2248d6";
    ctx.fillRect(x, y, barWidth, h);
    ctx.fillStyle = "#14223a";
    ctx.fillText(row.className, x, canvas.height - 20);
    ctx.fillText(`${row.avg}%`, x + 5, y - 8);
  });
}

function renderStats(insights) {
  const highPerformers = state.students.filter((s) => attendanceRate(s.id) >= 85).length;
  const cards = [
    ["Students", insights.totalStudents],
    ["Biometric scans", insights.totalScans],
    ["Avg attendance", `${insights.averageAttendance}%`],
    ["High performers", highPerformers],
  ];
  refs.stats.innerHTML = cards
    .map(([label, value]) => `<div class="stat"><div class="muted">${label}</div><strong>${value}</strong></div>`)
    .join("");
}

function renderStudents() {
  refs.studentTable.innerHTML = state.students
    .map((s) => {
      const rate = attendanceRate(s.id);
      const status = markStatus(rate);
      return `<tr>
        <td>${s.name}</td>
        <td>${s.className}</td>
        <td>${s.biometricType}</td>
        <td>${rate}%</td>
        <td class="${status.cls}">${status.label}</td>
      </tr>`;
    })
    .join("");
}

function renderRisks(riskStudents) {
  if (!riskStudents.length) {
    refs.riskList.innerHTML = "<li>Great! No at-risk students right now.</li>";
    return;
  }
  refs.riskList.innerHTML = riskStudents
    .map(
      (s) =>
        `<li><strong>${s.name}</strong> (${s.className}) — ${s.rate}% attendance. Suggestion: weekly guardian follow-up + peer mentor.</li>`
    )
    .join("");
}

function answerCopilot() {
  const q = refs.copilotInput.value.toLowerCase();
  const insights = calculateInsights();

  if (!q.trim()) {
    refs.copilotReply.textContent = "Please ask a question first.";
    return;
  }

  if (q.includes("at risk") || q.includes("risk")) {
    const names = insights.riskStudents.map((s) => `${s.name} (${s.rate}%)`).join(", ");
    refs.copilotReply.textContent = names
      ? `At-risk learners: ${names}. Action: assign teacher mentor, notify guardians, and set weekly attendance goals.`
      : "No at-risk students currently. Maintain momentum with recognition rewards.";
    return;
  }

  if (q.includes("improve") || q.includes("recommend")) {
    refs.copilotReply.textContent =
      "Recommendations:\n1) Auto-SMS alert after 2 missed sessions.\n2) Class attendance leaderboard with rewards.\n3) Saturday remediation for below-70% learners.\n4) Parent engagement meetings every 2 weeks.";
    return;
  }

  if (q.includes("pitch") || q.includes("competition") || q.includes("sesemat")) {
    refs.copilotReply.textContent =
      "Competition pitch highlights:\n• Biometrics reduces proxy attendance fraud.\n• Real-time analytics identifies learners at risk early.\n• Copilot gives actionable interventions for teachers.\n• Offline-first design works in low-connectivity schools.";
    return;
  }

  refs.copilotReply.textContent =
    `Current system snapshot: ${insights.totalStudents} students, ${insights.averageAttendance}% average attendance, ${insights.riskStudents.length} at-risk students. Ask for recommendations or at-risk list.`;
}

function seedDemo() {
  if (state.students.length > 0) {
    alert("Demo data is already loaded.");
    return;
  }

  const demoStudents = [
    ["Aisha Namara", "S2A", "Face ID", "FACE-AISHA"],
    ["Brian Okello", "S2A", "Fingerprint", "FING-BRIAN"],
    ["Claire Nansubuga", "S3B", "Face ID", "FACE-CLAIRE"],
    ["David Mukasa", "S3B", "Palm Scan", "PALM-DAVID"],
  ].map(([name, className, biometricType, biometricCode]) => ({
    id: uid(),
    name,
    className,
    biometricType,
    biometricCode,
    createdAt: new Date().toISOString(),
  }));

  state.students.push(...demoStudents);

  demoStudents.forEach((s, i) => {
    const base = i * 2;
    state.attendance.push(
      { id: uid(), studentId: s.id, present: true, sessionType: "Morning", timestamp: new Date(Date.now() - base * 86400000).toISOString() },
      { id: uid(), studentId: s.id, present: i === 1 ? false : true, sessionType: "Afternoon", timestamp: new Date(Date.now() - (base + 1) * 86400000).toISOString() },
      { id: uid(), studentId: s.id, present: i >= 2 ? false : true, sessionType: "Morning", timestamp: new Date(Date.now() - (base + 2) * 86400000).toISOString() }
    );
  });

  save();
  render();
}

function render() {
  const insights = calculateInsights();
  renderStats(insights);
  renderStudents();
  renderRisks(insights.riskStudents);
  drawChart(insights.classAverages);
}

refs.studentForm.addEventListener("submit", registerStudent);
refs.attendanceForm.addEventListener("submit", scanAttendance);
refs.askCopilotBtn.addEventListener("click", answerCopilot);
refs.seedDataBtn.addEventListener("click", seedDemo);

load();
render();
