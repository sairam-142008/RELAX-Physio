/* patients.js – Admin Patients Module */
'use strict';

let allPatients   = [];
let editPatientId = null;

// ── Load patients ──────────────────────────────────────
async function loadPatients(search = '') {
  try {
    const url = search ? `/api/patients?search=${encodeURIComponent(search)}` : '/api/patients';
    const res  = await fetch(url);
    const data = await res.json();
    allPatients = data.patients || [];
    renderPatientList();
  } catch {
    allPatients = [];
    renderPatientList();
  }
}

function renderPatientList() {
  const tbody = document.getElementById('patientsTbody');
  if (!tbody) return;

  if (!allPatients.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No patient profiles found.</td></tr>';
    document.getElementById('patientCount').textContent = '0 patients';
    return;
  }

  document.getElementById('patientCount').textContent = `${allPatients.length} patient${allPatients.length !== 1 ? 's' : ''}`;

  tbody.innerHTML = allPatients.map((p, i) => {
    const rec    = p.recovery || {};
    const pain   = rec.painBefore  > 0 ? Math.round(((rec.painBefore - rec.painCurrent) / rec.painBefore) * 100) : 0;
    const recPct = Math.max(0, pain);
    return `
    <tr>
      <td class="text-muted">${i+1}</td>
      <td>
        <div class="d-flex align-items-center gap-2">
          <div class="patient-avatar-sm">${(p.name||'?')[0].toUpperCase()}</div>
          <div>
            <strong>${esc(p.name)}</strong>
            <br><small class="text-muted">${esc(p.currentCondition || 'No condition set')}</small>
          </div>
        </div>
      </td>
      <td><a href="tel:${esc(p.phone)}">${esc(p.phone)}</a></td>
      <td>${esc(p.age||'—')} / ${esc(p.gender||'—')}</td>
      <td>
        <div class="recovery-mini">
          <div class="recovery-mini-bar">
            <div class="recovery-mini-fill" style="width:${recPct}%"></div>
          </div>
          <span class="recovery-mini-txt">${recPct}%</span>
        </div>
      </td>
      <td>${p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—'}</td>
      <td>
        <div class="d-flex gap-1 flex-wrap">
          <button class="action-btn ab-view"   title="View Profile"      onclick="viewPatient('${p._id}')"><i class="bi bi-eye-fill"></i></button>
          <button class="action-btn ab-status" title="Edit Recovery"     onclick="openRecoveryModal('${p._id}')"><i class="bi bi-graph-up-arrow"></i></button>
          <button class="action-btn" style="background:#f3e8ff;color:#7c3aed;" title="Add Note" onclick="openNoteModal('${p._id}')"><i class="bi bi-journal-plus"></i></button>
          <button class="action-btn" style="background:#fff3e0;color:#d97706;" title="Copy Profile Link" onclick="copyProfileLink('${p.profileToken}')"><i class="bi bi-share-fill"></i></button>
          <button class="action-btn ab-delete" title="Delete"            onclick="deletePatient('${p._id}')"><i class="bi bi-trash3-fill"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── View patient detail modal ──────────────────────────
async function viewPatient(id) {
  try {
    const res     = await fetch(`/api/patients/${id}`);
    const patient = await res.json();

    const rec = patient.recovery || {};
    const appts = (patient.appointmentIds || []).map(a => `
      <div class="d-flex align-items-center gap-2 py-1 border-bottom">
        <span class="badge bg-primary-subtle text-primary">${a.preferredDate || '—'}</span>
        <span>${esc(a.treatment || '—')}</span>
        <span class="ms-auto status-badge sb-${a.status||'pending'}">${a.status||'pending'}</span>
      </div>`).join('') || '<p class="text-muted small">No linked appointments.</p>';

    const notes = (patient.doctorNotes || []).slice().reverse().map(n => `
      <div class="mb-2 p-2 bg-light rounded">
        <div class="d-flex justify-content-between">
          <small class="text-muted">${n.date ? new Date(n.date).toLocaleDateString('en-IN') : '—'}</small>
          <small class="text-primary fw-semibold">${esc(n.addedBy || 'Doctor')}</small>
        </div>
        <p class="mb-0 small mt-1">${esc(n.note)}</p>
      </div>`).join('') || '<p class="text-muted small">No notes yet.</p>';

    document.getElementById('patientDetailBody').innerHTML = `
      <div class="row g-3">
        <div class="col-md-6">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Personal Info</h6>
          <table class="table table-sm table-borderless mb-0 small">
            <tr><td class="text-muted">Name</td><td><strong>${esc(patient.name)}</strong></td></tr>
            <tr><td class="text-muted">Phone</td><td>${esc(patient.phone)}</td></tr>
            <tr><td class="text-muted">Email</td><td>${esc(patient.email||'—')}</td></tr>
            <tr><td class="text-muted">Age</td><td>${esc(patient.age||'—')}</td></tr>
            <tr><td class="text-muted">Gender</td><td>${esc(patient.gender||'—')}</td></tr>
            <tr><td class="text-muted">Address</td><td>${esc(patient.address||'—')}</td></tr>
          </table>
        </div>
        <div class="col-md-6">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Recovery Data</h6>
          <table class="table table-sm table-borderless mb-0 small">
            <tr><td class="text-muted">Pain Before</td><td>${rec.painBefore||0}/10</td></tr>
            <tr><td class="text-muted">Pain Current</td><td>${rec.painCurrent||0}/10</td></tr>
            <tr><td class="text-muted">Mobility Before</td><td>${rec.mobilityBefore||0}%</td></tr>
            <tr><td class="text-muted">Mobility Current</td><td>${rec.mobilityCurrent||0}%</td></tr>
            <tr><td class="text-muted">Sessions Done</td><td>${rec.sessionsCompleted||0} / ${rec.totalSessions||10}</td></tr>
            <tr><td class="text-muted">Exercise Comp.</td><td>${rec.exerciseCompletion||0}%</td></tr>
          </table>
        </div>
        <div class="col-12">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Medical History</h6>
          <p class="small">${(patient.medicalHistory||[]).join(', ') || '—'}</p>
        </div>
        <div class="col-12">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Current Condition</h6>
          <p class="small">${esc(patient.currentCondition||'—')}</p>
        </div>
        <div class="col-12">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Treatment Plan</h6>
          <p class="small" style="white-space:pre-wrap">${esc(patient.treatmentPlan||'—')}</p>
        </div>
        <div class="col-12">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Appointment History</h6>
          ${appts}
        </div>
        <div class="col-12">
          <h6 class="text-muted small fw-bold text-uppercase mb-2">Doctor Notes</h6>
          ${notes}
        </div>
      </div>`;

    document.getElementById('patientDetailFooter').innerHTML = `
      <button class="btn btn-sm btn-outline-primary" onclick="editPatient('${patient._id}')"><i class="bi bi-pencil-fill me-1"></i>Edit Profile</button>
      <a href="https://wa.me/91${esc(patient.phone)}" target="_blank" class="btn btn-sm btn-success"><i class="bi bi-whatsapp me-1"></i>WhatsApp</a>
      <button class="btn btn-sm btn-warning" onclick="sendExReminder('${patient._id}')"><i class="bi bi-bell-fill me-1"></i>Exercise Reminder</button>
      <button class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Close</button>`;

    new bootstrap.Modal(document.getElementById('patientDetailModal')).show();
  } catch (e) {
    showAdminToast('Failed to load patient.', 'danger');
  }
}

// ── Copy profile link ──────────────────────────────────
function copyProfileLink(token) {
  const url = `${window.location.origin}/patient/${token}`;
  navigator.clipboard.writeText(url).then(() => {
    showAdminToast('Patient profile link copied!', 'success');
  }).catch(() => {
    prompt('Copy this link:', url);
  });
}

// ── Save patient (create/edit) ─────────────────────────
async function savePatient() {
  const btn  = document.getElementById('savePatientBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving…';

  const payload = {
    name:             document.getElementById('ptName').value.trim(),
    phone:            document.getElementById('ptPhone').value.trim(),
    email:            document.getElementById('ptEmail').value.trim(),
    age:              document.getElementById('ptAge').value,
    gender:           document.getElementById('ptGender').value,
    address:          document.getElementById('ptAddress').value.trim(),
    currentCondition: document.getElementById('ptCondition').value.trim(),
    treatmentPlan:    document.getElementById('ptTreatment').value.trim(),
    medicalHistory:   document.getElementById('ptMedHistory').value.split('\n').map(s=>s.trim()).filter(Boolean)
  };

  try {
    const url    = editPatientId ? `/api/patients/${editPatientId}` : '/api/patients';
    const method = editPatientId ? 'PUT' : 'POST';
    const res    = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('patientModal'))?.hide();
      showAdminToast(editPatientId ? 'Patient updated!' : 'Patient profile created!', 'success');
      loadPatients();
    } else {
      showAdminToast(data.message || 'Failed to save.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  } finally {
    btn.disabled  = false;
    btn.innerHTML = orig;
  }
}

// ── Open edit modal ────────────────────────────────────
async function editPatient(id) {
  bootstrap.Modal.getInstance(document.getElementById('patientDetailModal'))?.hide();
  try {
    const res     = await fetch(`/api/patients/${id}`);
    const patient = await res.json();
    editPatientId = id;
    document.getElementById('patientModalTitle').textContent = 'Edit Patient Profile';
    document.getElementById('ptName').value       = patient.name || '';
    document.getElementById('ptPhone').value      = patient.phone || '';
    document.getElementById('ptEmail').value      = patient.email || '';
    document.getElementById('ptAge').value        = patient.age || '';
    document.getElementById('ptGender').value     = patient.gender || '';
    document.getElementById('ptAddress').value    = patient.address || '';
    document.getElementById('ptCondition').value  = patient.currentCondition || '';
    document.getElementById('ptTreatment').value  = patient.treatmentPlan || '';
    document.getElementById('ptMedHistory').value = (patient.medicalHistory || []).join('\n');
    new bootstrap.Modal(document.getElementById('patientModal')).show();
  } catch {
    showAdminToast('Could not load patient.', 'danger');
  }
}

function openNewPatientModal() {
  editPatientId = null;
  document.getElementById('patientModalTitle').textContent = 'Add Patient Profile';
  document.getElementById('patientForm').reset();
  new bootstrap.Modal(document.getElementById('patientModal')).show();
}

// ── Recovery update modal ──────────────────────────────
function openRecoveryModal(id) {
  const patient = allPatients.find(p => p._id === id);
  if (!patient) return;
  const rec = patient.recovery || {};
  document.getElementById('recoveryPatientId').value  = id;
  document.getElementById('recPainBefore').value       = rec.painBefore  || 0;
  document.getElementById('recPainCurrent').value      = rec.painCurrent || 0;
  document.getElementById('recMobBefore').value        = rec.mobilityBefore  || 0;
  document.getElementById('recMobCurrent').value       = rec.mobilityCurrent || 0;
  document.getElementById('recSessions').value         = rec.sessionsCompleted || 0;
  document.getElementById('recTotalSessions').value    = rec.totalSessions || 10;
  document.getElementById('recExCompletion').value     = rec.exerciseCompletion || 0;
  document.getElementById('recoveryModalLabel').textContent = `Recovery – ${esc(patient.name)}`;
  new bootstrap.Modal(document.getElementById('recoveryModal')).show();
}

async function saveRecovery() {
  const id = document.getElementById('recoveryPatientId').value;
  const payload = {
    painBefore:         Number(document.getElementById('recPainBefore').value),
    painCurrent:        Number(document.getElementById('recPainCurrent').value),
    mobilityBefore:     Number(document.getElementById('recMobBefore').value),
    mobilityCurrent:    Number(document.getElementById('recMobCurrent').value),
    sessionsCompleted:  Number(document.getElementById('recSessions').value),
    totalSessions:      Number(document.getElementById('recTotalSessions').value),
    exerciseCompletion: Number(document.getElementById('recExCompletion').value)
  };
  try {
    const res = await fetch(`/api/patients/${id}/recovery`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('recoveryModal'))?.hide();
      showAdminToast('Recovery data updated!', 'success');
      loadPatients();
    } else {
      showAdminToast('Failed to update recovery.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
}

// ── Doctor note modal ──────────────────────────────────
function openNoteModal(id) {
  document.getElementById('notePatientId').value = id;
  document.getElementById('noteText').value      = '';
  const patient = allPatients.find(p => p._id === id);
  document.getElementById('noteModalLabel').textContent = `Add Note – ${patient ? esc(patient.name) : ''}`;
  new bootstrap.Modal(document.getElementById('noteModal')).show();
}

async function saveNote() {
  const id   = document.getElementById('notePatientId').value;
  const note = document.getElementById('noteText').value.trim();
  if (!note) return showAdminToast('Please enter a note.', 'danger');
  try {
    const res = await fetch(`/api/patients/${id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note, addedBy: 'Dr. M.A. Rafiq' })
    });
    if (res.ok) {
      bootstrap.Modal.getInstance(document.getElementById('noteModal'))?.hide();
      showAdminToast('Note added!', 'success');
    } else {
      showAdminToast('Failed to add note.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
}

// ── Delete patient ─────────────────────────────────────
async function deletePatient(id) {
  if (!confirm('Remove this patient profile?')) return;
  try {
    const res = await fetch(`/api/patients/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showAdminToast('Patient removed.', 'success');
      loadPatients();
    } else {
      showAdminToast('Failed to delete.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
}

// ── Exercise reminder via WhatsApp ─────────────────────
async function sendExReminder(patientId) {
  try {
    const res = await fetch('/api/whatsapp/exercise-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId })
    });
    const data = await res.json();
    showAdminToast(data.result?.reason === 'not_configured'
      ? 'WhatsApp not configured – set Twilio keys in .env'
      : 'Exercise reminder sent!', 'success');
  } catch {
    showAdminToast('Network error.', 'danger');
  }
}

// ── Search ─────────────────────────────────────────────
let patientSearchTimer;
function onPatientSearch(val) {
  clearTimeout(patientSearchTimer);
  patientSearchTimer = setTimeout(() => loadPatients(val), 400);
}
