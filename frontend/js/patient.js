/* patient.js – Patient-Facing Dashboard */
'use strict';

const token = window.location.pathname.split('/patient/')[1];
let patientData      = null;
let prescriptionData = null;

// ── Bootstrap ──────────────────────────────────────────
(async () => {
  if (!token) return showError();
  try {
    const [pRes, rxRes] = await Promise.all([
      fetch(`/api/patients/token/${token}`),
      fetch(`/api/prescriptions/patient-token/${token}`)
    ]);

    if (!pRes.ok) return showError();
    patientData = await pRes.json();
    prescriptionData = rxRes.ok ? await rxRes.json() : null;

    render();
  } catch (e) {
    showError();
  }
})();

// ── Render everything ─────────────────────────────────
function render() {
  document.getElementById('pdLoading').style.display = 'none';
  document.getElementById('pdMain').style.display    = '';

  renderProfile();
  renderRecovery();
  renderTreatment();
  renderExercises();
  renderNotes();
  renderAppointments();
}

function showError() {
  document.getElementById('pdLoading').style.display = 'none';
  document.getElementById('pdError').style.display   = 'flex';
}

// ── Profile ────────────────────────────────────────────
function renderProfile() {
  const p = patientData;
  document.getElementById('patientName').textContent    = p.name || '—';
  document.getElementById('patientAvatar').textContent  = (p.name || '?')[0].toUpperCase();
  document.getElementById('chipAge').innerHTML          = `<i class="bi bi-person-fill"></i> ${p.age ? p.age + ' yrs' : 'Age N/A'}`;
  document.getElementById('chipGender').innerHTML       = `<i class="bi bi-gender-ambiguous"></i> ${p.gender || 'N/A'}`;
  document.getElementById('chipPhone').innerHTML        = `<i class="bi bi-telephone-fill"></i> ${p.phone || '—'}`;
  document.getElementById('currentCondition').textContent = p.currentCondition || 'Current treatment condition not specified';
}

// ── Recovery ───────────────────────────────────────────
function renderRecovery() {
  const r = patientData.recovery || {};

  const painBefore  = r.painBefore  || 0;
  const painCurrent = r.painCurrent || 0;
  const mobBefore   = r.mobilityBefore  || 0;
  const mobCurrent  = r.mobilityCurrent || 0;
  const sessions    = r.sessionsCompleted || 0;
  const totalSess   = r.totalSessions    || 10;
  const exCompletion = r.exerciseCompletion || 0;

  // Pain bars (scale 0–10 → percentage)
  setTimeout(() => {
    document.getElementById('painBeforeFill').style.width  = `${painBefore * 10}%`;
    document.getElementById('painCurrentFill').style.width = `${painCurrent * 10}%`;
    document.getElementById('mobBeforeFill').style.width   = `${mobBefore}%`;
    document.getElementById('mobCurrentFill').style.width  = `${mobCurrent}%`;
  }, 300);

  document.getElementById('painBeforeVal').textContent  = `${painBefore}/10`;
  document.getElementById('painCurrentVal').textContent = `${painCurrent}/10`;
  document.getElementById('mobBeforeVal').textContent   = `${mobBefore}%`;
  document.getElementById('mobCurrentVal').textContent  = `${mobCurrent}%`;

  // Pain improvement
  if (painBefore > 0) {
    const imp = Math.round(((painBefore - painCurrent) / painBefore) * 100);
    document.getElementById('painImprovement').textContent = imp > 0 ? `↓ ${imp}% pain reduction` : '';
  }

  // Sessions circle (circumference = 2π × 40 ≈ 251.2)
  const sessionPct = Math.min(1, sessions / totalSess);
  setTimeout(() => {
    document.getElementById('sessionArc').setAttribute('stroke-dasharray', `${sessionPct * 251.2} 251.2`);
    document.getElementById('exerciseArc').setAttribute('stroke-dasharray', `${(exCompletion / 100) * 251.2} 251.2`);
  }, 400);

  document.getElementById('sessionsNum').textContent   = sessions;
  document.getElementById('sessionsTotal').textContent = `/ ${totalSess}`;
  document.getElementById('exercisePct').textContent   = `${exCompletion}%`;

  // Overall recovery
  let overallParts = [];
  if (painBefore > 0) overallParts.push(((painBefore - painCurrent) / painBefore) * 100);
  if (mobBefore > 0)  overallParts.push(((mobCurrent - mobBefore) / (100 - mobBefore)) * 100);
  overallParts.push(exCompletion);
  overallParts.push(sessionPct * 100);
  const overall = Math.max(0, Math.round(overallParts.reduce((a,b) => a+b, 0) / overallParts.length));
  document.getElementById('overallPct').textContent = `${overall}%`;
}

// ── Treatment Plan ─────────────────────────────────────
function renderTreatment() {
  const txt = patientData.treatmentPlan;
  document.getElementById('treatmentPlanText').textContent = txt || 'No treatment plan has been added yet.';
}

// ── Exercises ──────────────────────────────────────────
function renderExercises() {
  const container = document.getElementById('exerciseList');
  const rxGoals   = document.getElementById('rxGoals');

  if (!prescriptionData || !prescriptionData.exercises || !prescriptionData.exercises.length) {
    container.innerHTML = '<p class="pd-empty">No exercise plan assigned yet.</p>';
    return;
  }

  rxGoals.textContent = prescriptionData.treatmentGoals ? `Goal: ${prescriptionData.treatmentGoals}` : '';

  const today = new Date(); today.setHours(0,0,0,0);

  container.innerHTML = prescriptionData.exercises.map(ex => {
    const doneToday = (ex.completedDates || []).some(d => {
      const dd = new Date(d); dd.setHours(0,0,0,0);
      return dd.getTime() === today.getTime();
    });

    return `
    <div class="pd-exercise-item ${doneToday ? 'completed' : ''}" id="ex-${ex._id}">
      <div class="pd-ex-header" onclick="toggleExBody('${ex._id}')">
        <div class="pd-ex-check" onclick="event.stopPropagation(); markExercise('${ex._id}', '${prescriptionData._id}')">
          ${doneToday ? '<i class="bi bi-check-lg"></i>' : ''}
        </div>
        <span class="pd-ex-name">${esc(ex.name)}</span>
        <div class="pd-ex-meta">
          ${ex.duration  ? `<span class="pd-ex-tag"><i class="bi bi-clock"></i> ${esc(ex.duration)}</span>` : ''}
          ${ex.frequency ? `<span class="pd-ex-tag"><i class="bi bi-arrow-repeat"></i> ${esc(ex.frequency)}</span>` : ''}
          ${ex.sets      ? `<span class="pd-ex-tag">${esc(ex.sets)} sets × ${esc(ex.reps || '?')} reps</span>` : ''}
        </div>
      </div>
      <div class="pd-ex-body" id="exbody-${ex._id}">
        ${ex.instructions ? `<p class="pd-ex-instruction">${esc(ex.instructions)}</p>` : ''}
        ${ex.notes ? `<p class="pd-ex-notes"><i class="bi bi-info-circle"></i> ${esc(ex.notes)}</p>` : ''}
      </div>
    </div>`;
  }).join('');
}

function toggleExBody(id) {
  const body = document.getElementById(`exbody-${id}`);
  if (body) body.classList.toggle('open');
}

async function markExercise(exerciseId, prescriptionId) {
  try {
    const res = await fetch('/api/prescriptions/exercise-complete', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, prescriptionId, exerciseId })
    });
    const data = await res.json();
    if (res.ok) {
      const item  = document.getElementById(`ex-${exerciseId}`);
      const check = item?.querySelector('.pd-ex-check');
      item?.classList.add('completed');
      if (check) check.innerHTML = '<i class="bi bi-check-lg"></i>';
    }
  } catch (e) {}
}

// ── Doctor Notes ───────────────────────────────────────
function renderNotes() {
  const container = document.getElementById('notesTimeline');
  const notes = patientData.doctorNotes || [];
  if (!notes.length) {
    container.innerHTML = '<p class="pd-empty">No doctor notes yet.</p>';
    return;
  }
  // Newest first
  const sorted = [...notes].sort((a,b) => new Date(b.date) - new Date(a.date));
  container.innerHTML = sorted.map(n => `
    <div class="pd-note-item">
      <div class="pd-note-dot"><i class="bi bi-clipboard2-pulse-fill"></i></div>
      <div class="pd-note-content">
        <div class="pd-note-date">${n.date ? new Date(n.date).toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'}) : '—'}</div>
        <div class="pd-note-text">${esc(n.note)}</div>
        <div class="pd-note-by">— ${esc(n.addedBy || 'Doctor')}</div>
      </div>
    </div>`).join('');
}

// ── Appointment History ────────────────────────────────
function renderAppointments() {
  const container = document.getElementById('apptList');
  const appts = patientData.appointmentIds || [];
  if (!appts.length) {
    container.innerHTML = '<p class="pd-empty">No appointments linked yet.</p>';
    return;
  }
  const sorted = [...appts].sort((a,b) => new Date(b.preferredDate) - new Date(a.preferredDate));
  container.innerHTML = sorted.map(a => {
    const d   = a.preferredDate ? new Date(a.preferredDate) : null;
    const day = d ? d.getDate()   : '—';
    const mon = d ? d.toLocaleDateString('en-IN', { month:'short' }) : '';
    return `
    <div class="pd-appt-item">
      <div class="pd-appt-date">
        <div class="day">${day}</div>
        <div class="mon">${mon}</div>
      </div>
      <div class="pd-appt-info">
        <div class="pd-appt-treatment">${esc(a.treatment || '—')}</div>
        <div class="pd-appt-time"><i class="bi bi-clock"></i> ${esc(a.preferredTime || '—')}</div>
      </div>
      <span class="pd-appt-status ${a.status || 'pending'}">${a.status || 'pending'}</span>
    </div>`;
  }).join('');
}

// ── PDF Download ───────────────────────────────────────
function downloadPDF() {
  const p  = patientData;
  const r  = p.recovery || {};
  const rx = prescriptionData;

  const exercisesHtml = rx && rx.exercises && rx.exercises.length
    ? rx.exercises.map((ex, i) => `
      <tr>
        <td>${i+1}. <strong>${esc(ex.name)}</strong></td>
        <td>${esc(ex.duration || '—')}</td>
        <td>${esc(ex.frequency || '—')}</td>
        <td>${esc(ex.instructions || '—')}</td>
      </tr>`).join('')
    : '<tr><td colspan="4">No exercises prescribed.</td></tr>';

  const html = `
  <!DOCTYPE html>
  <html><head>
    <title>Health Profile – ${esc(p.name)}</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; color: #1e293b; margin: 0; padding: 24px; }
      h1   { font-size: 22px; color: #0a9487; margin-bottom: 4px; }
      h2   { font-size: 14px; color: #1a5fa8; margin: 20px 0 8px; border-bottom: 2px solid #e6faf8; padding-bottom: 4px; }
      .header { display:flex; justify-content:space-between; align-items:center; border-bottom: 2px solid #0a9487; padding-bottom: 12px; margin-bottom: 16px; }
      .clinic-name { font-size: 10px; color: #64748b; text-align: right; }
      .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
      .info-item label { font-size:10px; color:#64748b; text-transform:uppercase; display:block; }
      .info-item span  { font-weight:600; font-size:12px; }
      table { width:100%; border-collapse:collapse; margin-top:8px; }
      th { background:#0a9487; color:#fff; padding:7px 10px; text-align:left; font-size:11px; }
      td { border-bottom:1px solid #e2e8f0; padding:6px 10px; }
      .footer { margin-top:24px; text-align:center; font-size:10px; color:#64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    </style>
  </head><body>
    <div class="header">
      <div>
        <h1>🏥 Health Profile</h1>
        <div>${esc(p.name)} | ${esc(p.phone)}</div>
      </div>
      <div class="clinic-name">
        RELAX Physiotherapy Centre<br>
        Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T.<br>
        APHB Colony, Bhuvanagiri, Telangana<br>
        Generated: ${new Date().toLocaleDateString('en-IN')}
      </div>
    </div>

    <h2>Personal Information</h2>
    <div class="info-grid">
      <div class="info-item"><label>Age</label><span>${p.age || '—'}</span></div>
      <div class="info-item"><label>Gender</label><span>${p.gender || '—'}</span></div>
      <div class="info-item"><label>Phone</label><span>${p.phone || '—'}</span></div>
      <div class="info-item"><label>Email</label><span>${p.email || '—'}</span></div>
      <div class="info-item" style="grid-column:1/-1"><label>Address</label><span>${p.address || '—'}</span></div>
    </div>

    <h2>Current Condition</h2>
    <p>${esc(p.currentCondition || '—')}</p>

    <h2>Recovery Progress</h2>
    <div class="info-grid">
      <div class="info-item"><label>Pain Before</label><span>${r.painBefore || 0}/10</span></div>
      <div class="info-item"><label>Pain Current</label><span>${r.painCurrent || 0}/10</span></div>
      <div class="info-item"><label>Mobility Before</label><span>${r.mobilityBefore || 0}%</span></div>
      <div class="info-item"><label>Mobility Current</label><span>${r.mobilityCurrent || 0}%</span></div>
      <div class="info-item"><label>Sessions Done</label><span>${r.sessionsCompleted || 0} / ${r.totalSessions || 10}</span></div>
      <div class="info-item"><label>Exercise Completion</label><span>${r.exerciseCompletion || 0}%</span></div>
    </div>

    <h2>Treatment Plan</h2>
    <p>${esc(p.treatmentPlan || '—')}</p>

    ${rx ? `
    <h2>Exercise Prescription</h2>
    <p><strong>Goal:</strong> ${esc(rx.treatmentGoals || '—')} | <strong>Doctor:</strong> ${esc(rx.doctorName || '—')}</p>
    <table>
      <thead><tr><th>Exercise</th><th>Duration</th><th>Frequency</th><th>Instructions</th></tr></thead>
      <tbody>${exercisesHtml}</tbody>
    </table>` : ''}

    <div class="footer">
      RELAX Physiotherapy Centre · Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T. · Tel: 9032116391
    </div>
  </body></html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  win.print();
}

// ── Helpers ────────────────────────────────────────────
function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
