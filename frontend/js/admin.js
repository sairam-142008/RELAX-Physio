/* ── Admin Dashboard JS ── */
'use strict';

let allAppointments = [];
let filtered        = [];
let currentPage     = 1;
const PER_PAGE      = 10;

// ── Page switching ────────────────────────────────────
function switchPage(page) {
  const pages = ['dashboard','appointments','therapies','services','settings','patients','analytics','prescriptions'];
  pages.forEach(p => {
    const el = document.getElementById(`page${p.charAt(0).toUpperCase()+p.slice(1)}`);
    if (el) el.style.display = (p === page) ? '' : 'none';
  });

  const titles = {
    dashboard:     'Dashboard',
    appointments:  'Appointments',
    therapies:     'Therapies We Offer',
    services:      'Services & Pricing',
    settings:      'Clinic Settings',
    patients:      'Patient Profiles',
    analytics:     'Analytics',
    prescriptions: 'Exercise Prescriptions'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  document.querySelectorAll('.sn-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });

  if (page === 'appointments')                        applyFilters();
  if (page === 'settings' || page === 'therapies' || page === 'services') loadSettings();
  if (page === 'patients')                            loadPatients();
  if (page === 'analytics')                           loadAnalytics();
  if (page === 'prescriptions')                       loadPrescriptions();
}

document.querySelectorAll('.sn-link[data-page]').forEach(l => {
  l.addEventListener('click', e => {
    e.preventDefault();
    switchPage(l.dataset.page);
    // Close sidebar on mobile after navigation
    if (window.innerWidth < 769) closeSidebar();
  });
});

// ── Sidebar toggle (mobile) ───────────────────────────
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  const ov = document.getElementById('sidebarOverlay');
  if (ov) ov.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  const ov = document.getElementById('sidebarOverlay');
  if (ov) ov.classList.remove('active');
  document.body.style.overflow = '';
}
document.getElementById('sidebarToggle')?.addEventListener('click', () => {
  const sidebar = document.getElementById('sidebar');
  if (sidebar.classList.contains('open')) closeSidebar();
  else openSidebar();
});
document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);

// ── Fetch all appointments ────────────────────────────
async function fetchAppointments() {
  try {
    const res  = await fetch('/api/appointments');
    const data = await res.json();
    allAppointments = Array.isArray(data) ? data : (data.appointments || []);
    renderDashboard();
    applyFilters();
  } catch {
    allAppointments = [];
    renderDashboard();
  }
}

// ── Dashboard stats + recent table ───────────────────
function renderDashboard() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('statTotal').textContent     = allAppointments.length;
  document.getElementById('statTotal').textContent     = allAppointments.length;
  const approvedStat = document.getElementById('statApproved');
  if (approvedStat) approvedStat.textContent = allAppointments.filter(a => a.status === 'approved' || a.status === 'confirmed').length;
  const pendingCount = allAppointments.filter(a => a.status === 'pending').length;
  document.getElementById('statPending').textContent   = pendingCount;
  const rejectedStat = document.getElementById('statRejected');
  if (rejectedStat) rejectedStat.textContent = allAppointments.filter(a => a.status === 'rejected').length;

  const badge = document.getElementById('pendingBadge');
  if (badge) {
    badge.textContent = pendingCount;
    badge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
  }

  const recent = [...allAppointments].reverse().slice(0, 5);
  const tbody  = document.getElementById('recentTbody');

  if (!recent.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">No appointments yet.</td></tr>';
    return;
  }

  tbody.innerHTML = recent.map(a => `
    <tr>
      <td><strong>${esc(a.name)}</strong><br><small class="text-muted">${esc(a.phone)}</small></td>
      <td>${esc(a.treatment)}</td>
      <td>${fmtDate(a.preferredDate || a.date)}</td>
      <td>${esc(a.preferredTime || a.time || '—')}</td>
      <td><span class="status-badge sb-${a.status || 'pending'}">${a.status || 'pending'}</span></td>
    </tr>`).join('');
}

// ── Filter & render appointments table ───────────────
function applyFilters() {
  const search = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const date   = document.getElementById('filterDate')?.value || '';
  const status = document.getElementById('filterStatus')?.value || '';

  filtered = allAppointments.filter(a => {
    const matchSearch = !search ||
      (a.name      || '').toLowerCase().includes(search) ||
      (a.phone     || '').includes(search) ||
      (a.treatment || '').toLowerCase().includes(search) ||
      (a.email     || '').toLowerCase().includes(search);
    const matchDate   = !date   || (a.preferredDate || a.date || '').startsWith(date);
    const matchStatus = !status || (a.status || 'pending') === status;
    return matchSearch && matchDate && matchStatus;
  }).reverse();

  currentPage = 1;
  renderTable();
}

function renderTable() {
  const tbody = document.getElementById('appointmentsTbody');
  const start = (currentPage - 1) * PER_PAGE;
  const page  = filtered.slice(start, start + PER_PAGE);

  if (!page.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-muted">No appointments found.</td></tr>';
    renderPagination();
    return;
  }

  tbody.innerHTML = page.map((a, i) => `
    <tr>
      <td class="text-muted">${start + i + 1}</td>
      <td><strong>${esc(a.name)}</strong><br><small class="text-muted">${esc(a.email || '')}</small></td>
      <td><a href="tel:${esc(a.phone)}">${esc(a.phone)}</a></td>
      <td>${esc(a.age || '—')} / ${esc(a.gender || '—')}</td>
      <td>${esc(a.treatment)}</td>
      <td>${fmtDate(a.preferredDate || a.date)}</td>
      <td>${esc(a.preferredTime || a.time || '—')}</td>
      <td><span class="status-badge sb-${a.status || 'pending'}">${a.status || 'pending'}</span></td>
      <td>
        <div class="d-flex gap-1">
          <button class="action-btn ab-view"   title="View"   onclick="viewDetail('${a._id}')"><i class="bi bi-eye-fill"></i></button>
          ${(a.status === 'pending') ? `
            <button class="btn btn-sm btn-success py-0 px-2" title="Approve" onclick="quickUpdateStatus('${a._id}', 'approved')"><i class="bi bi-check-lg"></i></button>
            <button class="btn btn-sm btn-danger py-0 px-2" title="Reject" onclick="openRejectModal('${a._id}')"><i class="bi bi-x-lg"></i></button>
          ` : ''}
          <button class="action-btn ab-status" title="Status" onclick="openStatus('${a._id}','${a.status||'pending'}')"><i class="bi bi-pencil-fill"></i></button>
          <button class="action-btn ab-delete" title="Delete" onclick="openDelete('${a._id}')"><i class="bi bi-trash3-fill"></i></button>
        </div>
      </td>
    </tr>`).join('');

  renderPagination();
}

function renderPagination() {
  const total = filtered.length;
  const pages = Math.ceil(total / PER_PAGE);
  const start = (currentPage - 1) * PER_PAGE + 1;
  const end   = Math.min(currentPage * PER_PAGE, total);

  document.getElementById('paginationInfo').textContent =
    total ? `Showing ${start}–${end} of ${total} appointments` : '';

  const wrap = document.getElementById('paginationBtns');
  wrap.innerHTML = '';

  for (let p = 1; p <= pages; p++) {
    const btn = document.createElement('button');
    btn.className = `btn btn-sm ${p === currentPage ? 'btn-primary' : 'btn-outline-secondary'}`;
    btn.textContent = p;
    btn.onclick = () => { currentPage = p; renderTable(); };
    wrap.appendChild(btn);
  }
}

// ── View detail ───────────────────────────────────────
function viewDetail(id) {
  const a = allAppointments.find(x => x._id === id);
  if (!a) return;

  document.getElementById('detailBody').innerHTML = `
    <div class="detail-grid">
      <div class="detail-row"><label>Patient Name</label><p>${esc(a.name)}</p></div>
      <div class="detail-row"><label>Mobile</label><p><a href="tel:${esc(a.phone)}">${esc(a.phone)}</a></p></div>
      <div class="detail-row"><label>Email</label><p>${esc(a.email || 'Not provided')}</p></div>
      <div class="detail-row"><label>Age / Gender</label><p>${esc(a.age || '—')} / ${esc(a.gender || '—')}</p></div>
      <div class="detail-row"><label>Treatment</label><p>${esc(a.treatment)}</p></div>
      <div class="detail-row"><label>Status</label><p><span class="status-badge sb-${a.status||'pending'}">${a.status||'pending'}</span></p></div>
      <div class="detail-row"><label>Preferred Date</label><p>${fmtDate(a.preferredDate || a.date)}</p></div>
      <div class="detail-row"><label>Preferred Time</label><p>${esc(a.preferredTime || a.time || '—')}</p></div>
      <div class="detail-row" style="grid-column:1/-1"><label>Address</label><p>${esc(a.address || 'Not provided')}</p></div>
      <div class="detail-row" style="grid-column:1/-1"><label>Notes</label><p>${esc(a.notes || 'None')}</p></div>
      <div class="detail-row"><label>Booked On</label><p>${a.createdAt ? new Date(a.createdAt).toLocaleString('en-IN') : '—'}</p></div>
    </div>`;

  document.getElementById('detailFooter').innerHTML = `
    <a href="https://wa.me/91${esc(a.phone)}" target="_blank" class="btn btn-sm btn-success"><i class="bi bi-whatsapp me-1"></i> WhatsApp Patient</a>
    <a href="tel:${esc(a.phone)}" class="btn btn-sm btn-primary"><i class="bi bi-telephone-fill me-1"></i> Call Patient</a>
    <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Close</button>`;

  new bootstrap.Modal(document.getElementById('detailModal')).show();
}

// ── WhatsApp Notification to Patient ──────────────────
function sendWhatsAppNotification(appt, newStatus, rejectReason) {
  if (!appt || !appt.phone) return;

  const patientName = appt.name || 'Patient';
  const treatment = appt.treatment || '';
  const date = appt.preferredDate || appt.date || '';
  const time = appt.preferredTime || appt.time || '';

  let message = '';

  if (newStatus === 'approved' || newStatus === 'confirmed') {
    message = `Hello ${patientName},\n\n` +
      `✅ *Your Appointment is Confirmed!*\n\n` +
      `🏥 *RELAX Physiotherapy Centre*\n` +
      `👨‍⚕️ Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T.\n\n` +
      `📋 *Appointment Details:*\n` +
      `• Treatment: ${treatment}\n` +
      `• Date: ${date}\n` +
      `• Time: ${time}\n\n` +
      `Please arrive 10 minutes early.\n` +
      `Thank you! 🙏`;
  } else if (newStatus === 'rejected') {
    message = `Hello ${patientName},\n\n` +
      `❌ *Appointment Update*\n\n` +
      `We regret to inform you that your appointment has been rescheduled/declined.\n\n` +
      `📋 *Details:*\n` +
      `• Treatment: ${treatment}\n` +
      `• Date: ${date}\n` +
      `• Time: ${time}\n` +
      (rejectReason ? `• Reason: ${rejectReason}\n` : '') +
      `\nPlease book a new appointment or contact us for assistance.\n` +
      `🏥 RELAX Physiotherapy Centre\n` +
      `Thank you! 🙏`;
  } else {
    message = `Hello ${patientName},\n\n` +
      `ℹ️ *Appointment Status Update*\n\n` +
      `Your appointment status has been updated to: *${newStatus.toUpperCase()}*\n\n` +
      `📋 *Details:*\n` +
      `• Treatment: ${treatment}\n` +
      `• Date: ${date}\n` +
      `• Time: ${time}\n\n` +
      `🏥 RELAX Physiotherapy Centre\n` +
      `Thank you! 🙏`;
  }

  const phone = appt.phone.replace(/\D/g, '');
  const waNumber = phone.startsWith('91') ? phone : `91${phone}`;
  window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank');
}

// ── Update status ─────────────────────────────────────
function openStatus(id, current) {
  document.getElementById('statusApptId').value = id;
  document.getElementById('statusSelect').value = current;
  new bootstrap.Modal(document.getElementById('statusModal')).show();
}

document.getElementById('confirmStatusBtn')?.addEventListener('click', async () => {
  const id     = document.getElementById('statusApptId').value;
  const status = document.getElementById('statusSelect').value;
  try {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status }),
    });
    if (res.ok) {
      const appt = allAppointments.find(a => a._id === id);
      if (appt) appt.status = status;
      bootstrap.Modal.getInstance(document.getElementById('statusModal')).hide();
      renderDashboard();
      applyFilters();
      showAdminToast('Status updated successfully!', 'success');
      sendWhatsAppNotification(appt, status);
    } else {
      showAdminToast('Failed to update status.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
});

async function quickUpdateStatus(id, status) {
  try {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status }),
    });
    if (res.ok) {
      const appt = allAppointments.find(a => a._id === id);
      if (appt) appt.status = status;
      renderDashboard();
      applyFilters();
      showAdminToast('Status updated successfully!', 'success');
      sendWhatsAppNotification(appt, status);
    } else {
      showAdminToast('Failed to update status.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
}

function openRejectModal(id) {
  document.getElementById('rejectApptId').value = id;
  document.getElementById('rejectReasonSelect').value = 'Doctor unavailable';
  document.getElementById('customReasonDiv').style.display = 'none';
  document.getElementById('customReasonInput').value = '';
  new bootstrap.Modal(document.getElementById('rejectModal')).show();
}

async function submitRejection() {
  const id = document.getElementById('rejectApptId').value;
  const selectVal = document.getElementById('rejectReasonSelect').value;
  const customVal = document.getElementById('customReasonInput').value;
  const rejectReason = (selectVal === 'Custom reason') ? customVal : selectVal;
  
  if (selectVal === 'Custom reason' && !rejectReason.trim()) {
    return showAdminToast('Please enter a custom reason', 'danger');
  }
  
  const btn = document.getElementById('confirmRejectBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span>`;

  try {
    const res = await fetch(`/api/appointments/${id}/status`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'rejected', rejectReason }),
    });
    if (res.ok) {
      const appt = allAppointments.find(a => a._id === id);
      if (appt) { appt.status = 'rejected'; appt.rejectReason = rejectReason; }
      bootstrap.Modal.getInstance(document.getElementById('rejectModal')).hide();
      renderDashboard();
      applyFilters();
      showAdminToast('Appointment rejected.', 'success');
      sendWhatsAppNotification(appt, 'rejected', rejectReason);
    } else {
      showAdminToast('Failed to reject appointment.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
}

// ── Delete ────────────────────────────────────────────
function openDelete(id) {
  document.getElementById('deleteApptId').value = id;
  new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

document.getElementById('confirmDeleteBtn')?.addEventListener('click', async () => {
  const id = document.getElementById('deleteApptId').value;
  try {
    const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      allAppointments = allAppointments.filter(a => a._id !== id);
      bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
      renderDashboard();
      applyFilters();
      showAdminToast('Appointment deleted.', 'success');
    } else {
      showAdminToast('Failed to delete.', 'danger');
    }
  } catch {
    showAdminToast('Network error.', 'danger');
  }
});

// ── Filter listeners ──────────────────────────────────
document.getElementById('searchInput')?.addEventListener('input',  applyFilters);
document.getElementById('filterDate')?.addEventListener('change',  applyFilters);
document.getElementById('filterStatus')?.addEventListener('change',applyFilters);
document.getElementById('clearFilters')?.addEventListener('click', () => {
  document.getElementById('searchInput').value  = '';
  document.getElementById('filterDate').value   = '';
  document.getElementById('filterStatus').value = '';
  applyFilters();
});

// ── Export Excel (CSV) ────────────────────────────────
document.getElementById('exportExcel')?.addEventListener('click', () => {
  const headers = ['Name','Phone','Email','Age','Gender','Treatment','Date','Time','Address','Status','Notes','Booked On'];
  const rows    = filtered.map(a => [
    a.name, a.phone, a.email||'', a.age||'', a.gender||'',
    a.treatment, a.preferredDate||a.date||'', a.preferredTime||a.time||'',
    a.address||'', a.status||'pending', a.notes||'',
    a.createdAt ? new Date(a.createdAt).toLocaleString('en-IN') : '',
  ]);

  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  downloadFile(csv, 'appointments.csv', 'text/csv');
});

// ── Export PDF (simple print) ─────────────────────────
document.getElementById('exportPdf')?.addEventListener('click', () => {
  const rows = filtered.map((a, i) => `
    <tr>
      <td>${i+1}</td><td>${esc(a.name)}</td><td>${esc(a.phone)}</td>
      <td>${esc(a.treatment)}</td><td>${fmtDate(a.preferredDate||a.date)}</td>
      <td>${esc(a.preferredTime||a.time||'—')}</td>
      <td>${a.status||'pending'}</td>
    </tr>`).join('');

  const html = `<html><head><title>Appointments – RELAX Physio</title>
    <style>body{font-family:Arial,sans-serif;font-size:12px}table{width:100%;border-collapse:collapse}
    th,td{border:1px solid #ccc;padding:7px 10px;text-align:left}th{background:#1a5fa8;color:#fff}
    h2{color:#1a5fa8}</style></head><body>
    <h2>RELAX Physiotherapy Centre – Appointments</h2>
    <p>Generated: ${new Date().toLocaleString('en-IN')}</p>
    <table><thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Treatment</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
    <tbody>${rows}</tbody></table></body></html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  win.print();
});

// ── Settings Logic ────────────────────────────────────
const daysOfWeek = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

// Expose dynamic row addition functions to window scope for inline onclicks
window.addNewDoctorRow = function(data = {}) {
  const container = document.getElementById('doctorsEditorContainer');
  if (!container) return;
  const div = document.createElement('div');
  div.className = 'card p-3 border position-relative doctor-row';
  div.innerHTML = `
    <button type="button" class="btn-close position-absolute top-0 end-0 m-2" onclick="this.closest('.doctor-row').remove()" aria-label="Remove"></button>
    <div class="row g-2">
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Doctor Name</label>
        <input type="text" class="form-control form-control-sm doc-name" value="${esc(data.name || '')}" required />
      </div>
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Phone Number</label>
        <input type="text" class="form-control form-control-sm doc-phone" value="${esc(data.phone || '')}" required />
      </div>
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Degree</label>
        <input type="text" class="form-control form-control-sm doc-degree" value="${esc(data.degree || 'Bachelor of Physiotherapy (B.P.T.)')}" required />
      </div>
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Experience (e.g. 10+ Years Exp.)</label>
        <input type="text" class="form-control form-control-sm doc-experience" value="${esc(data.experience || '')}" required />
      </div>
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Tags (comma-separated)</label>
        <input type="text" class="form-control form-control-sm doc-tags" value="${esc((data.tags || []).join(', '))}" placeholder="e.g. Neuro Rehab, Orthopaedic" />
      </div>
      <div class="col-md-4">
        <label class="form-label small fw-bold mb-1">Badge</label>
        <input type="text" class="form-control form-control-sm doc-badge" value="${esc(data.badge || 'Registered & Certified')}" />
      </div>
      <div class="col-12">
        <label class="form-label small fw-bold mb-1">Short Biography / Description</label>
        <textarea class="form-control form-control-sm doc-description" rows="2" required>${esc(data.description || '')}</textarea>
      </div>
    </div>
  `;
  container.appendChild(div);
};

window.addNewTherapyRow = function(data = {}) {
  const container = document.getElementById('therapiesEditorContainer');
  if (!container) return;
  const div = document.createElement('div');
  div.className = 'col-md-6 therapy-row';
  div.innerHTML = `
    <div class="card p-3 border position-relative h-100">
      <button type="button" class="btn-close position-absolute top-0 end-0 m-2" onclick="this.closest('.therapy-row').remove()" aria-label="Remove"></button>
      <div class="mb-2">
        <label class="form-label small fw-bold mb-1">Therapy Title</label>
        <input type="text" class="form-control form-control-sm therapy-title" value="${esc(data.title || '')}" required />
      </div>
      <div class="mb-2">
        <label class="form-label small fw-bold mb-1">Description</label>
        <textarea class="form-control form-control-sm therapy-desc" rows="2" required>${esc(data.description || '')}</textarea>
      </div>
      <div class="mb-2">
        <label class="form-label small fw-bold mb-1">Image Path/URL</label>
        <input type="text" class="form-control form-control-sm therapy-image-url" value="${esc(data.image || '')}" required />
      </div>
      <div class="mb-0">
        <label class="form-label small fw-bold mb-1">Upload New Image</label>
        <div class="input-group input-group-sm">
          <input type="file" class="form-control therapy-file-input" accept="image/*" onchange="uploadTherapyImage(this)" />
          <span class="input-group-text upload-status d-none"><span class="spinner-border spinner-border-sm"></span></span>
        </div>
      </div>
    </div>
  `;
  container.appendChild(div);
};

window.uploadTherapyImage = async function(fileInput) {
  const file = fileInput.files[0];
  if (!file) return;
  const statusSpan = fileInput.nextElementSibling;
  statusSpan.classList.remove('d-none');
  const formData = new FormData();
  formData.append('image', file);
  try {
    const res = await fetch('/api/settings/upload', {
      method: 'POST',
      body: formData
    });
    const json = await res.json();
    if (res.ok && json.success) {
      const therapyCard = fileInput.closest('.therapy-row');
      therapyCard.querySelector('.therapy-image-url').value = json.url;
      showAdminToast('Image uploaded successfully!', 'success');
    } else {
      showAdminToast(json.error || 'Upload failed', 'danger');
    }
  } catch (err) {
    showAdminToast('Error uploading image', 'danger');
  } finally {
    statusSpan.classList.add('d-none');
  }
};

window.addNewServiceRow = function(data = {}) {
  const container = document.getElementById('servicesEditorContainer');
  if (!container) return;
  const div = document.createElement('div');
  div.className = 'col-md-6 service-row';
  div.innerHTML = `
    <div class="card p-3 border position-relative h-100">
      <button type="button" class="btn-close position-absolute top-0 end-0 m-2" onclick="this.closest('.service-row').remove()" aria-label="Remove"></button>
      <div class="row g-2">
        <div class="col-md-6">
          <label class="form-label small fw-bold mb-1">Service Name</label>
          <input type="text" class="form-control form-control-sm service-name" value="${esc(data.name || '')}" required />
        </div>
        <div class="col-md-6">
          <label class="form-label small fw-bold mb-1">Bootstrap Icon Class</label>
          <input type="text" class="form-control form-control-sm service-icon" value="${esc(data.icon || 'bi-activity')}" placeholder="e.g. bi-activity" required />
        </div>
        <div class="col-md-12">
          <label class="form-label small fw-bold mb-1">Price (₹)</label>
          <div class="input-group input-group-sm">
            <span class="input-group-text">₹</span>
            <input type="number" class="form-control service-fee" value="${data.fee || 0}" />
            <div class="input-group-text">
              <input class="form-check-input mt-0 service-has-fee" type="checkbox" ${data.hasFee ? 'checked' : ''}>
              <span class="ms-1 small">Show Price?</span>
            </div>
          </div>
        </div>
        <div class="col-12">
          <label class="form-label small fw-bold mb-1">Description</label>
          <textarea class="form-control form-control-sm service-desc" rows="2" required>${esc(data.description || '')}</textarea>
        </div>
      </div>
    </div>
  `;
  container.appendChild(div);
};

async function loadSettings() {
  try {
    const res = await fetch('/api/settings');
    if (res.ok) {
      const data = await res.json();
      document.getElementById('setPrimaryPhone').value   = data.primaryPhone   || '';
      document.getElementById('setSecondaryPhone').value = data.secondaryPhone || '';
      document.getElementById('setWhatsappNumber').value = data.whatsappNumber || '';
      document.getElementById('setEmail').value          = data.email          || '';
      document.getElementById('setAddressLine1').value   = data.addressLine1   || '';
      document.getElementById('setAddressLine2').value   = data.addressLine2   || '';
      document.getElementById('setMapUrl').value         = data.mapEmbedUrl    || '';
      
      // New fields
      document.getElementById('setInstagramUrl').value         = data.instagramUrl         || '';
      document.getElementById('setHomeConsultationFee').value  = data.homeConsultationFee  || '';
      document.getElementById('setTherapyCentreFee').value     = data.therapyCentreFee     || '';
      document.getElementById('setMassageFeeRange').value      = data.massageFeeRange      || '';

      // Populate dynamic Doctors
      const docContainer = document.getElementById('doctorsEditorContainer');
      if (docContainer) {
        docContainer.innerHTML = '';
        if (data.doctors && data.doctors.length) {
          data.doctors.forEach(d => window.addNewDoctorRow(d));
        } else {
          // Add one empty doctor row
          window.addNewDoctorRow();
        }
      }

      // Populate dynamic Therapies
      const therapyContainer = document.getElementById('therapiesEditorContainer');
      if (therapyContainer) {
        therapyContainer.innerHTML = '';
        if (data.therapies && data.therapies.length) {
          data.therapies.forEach(t => window.addNewTherapyRow(t));
        } else {
          window.addNewTherapyRow();
        }
      }

      // Populate dynamic Services
      const serviceContainer = document.getElementById('servicesEditorContainer');
      if (serviceContainer) {
        serviceContainer.innerHTML = '';
        if (data.services && data.services.length) {
          data.services.forEach(s => window.addNewServiceRow(s));
        } else {
          window.addNewServiceRow();
        }
      }

      const tbody = document.getElementById('availabilityTbody');
      if (tbody) {
        tbody.innerHTML = daysOfWeek.map(day => {
          const avail = data.availability?.[day] || { isWorking: true, start: '09:00', end: '21:00' };
          const checked = avail.isWorking ? 'checked' : '';
          return `
            <tr>
              <td class="text-capitalize fw-medium">${day}</td>
              <td>
                <div class="form-check form-switch d-flex justify-content-center">
                  <input class="form-check-input avail-working" type="checkbox" data-day="${day}" ${checked}>
                </div>
              </td>
              <td><input type="time" class="form-control form-control-sm mx-auto avail-start" data-day="${day}" value="${avail.start || '09:00'}" style="max-width:100px;"></td>
              <td><input type="time" class="form-control form-control-sm mx-auto avail-end" data-day="${day}" value="${avail.end || '21:00'}" style="max-width:100px;"></td>
            </tr>
          `;
        }).join('');
      }
    }
  } catch (err) {
    showAdminToast('Failed to load settings.', 'danger');
  }
}

document.getElementById('settingsForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('saveSettingsBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Saving...`;

  const payload = {
    primaryPhone:        document.getElementById('setPrimaryPhone').value.trim(),
    secondaryPhone:      document.getElementById('setSecondaryPhone').value.trim(),
    whatsappNumber:      document.getElementById('setWhatsappNumber').value.trim(),
    email:               document.getElementById('setEmail').value.trim(),
    addressLine1:        document.getElementById('setAddressLine1').value.trim(),
    addressLine2:        document.getElementById('setAddressLine2').value.trim(),
    mapEmbedUrl:         document.getElementById('setMapUrl').value.trim(),
    instagramUrl:        document.getElementById('setInstagramUrl').value.trim(),
    homeConsultationFee: parseInt(document.getElementById('setHomeConsultationFee').value, 10) || 0,
    therapyCentreFee:    parseInt(document.getElementById('setTherapyCentreFee').value, 10) || 0,
    massageFeeRange:     document.getElementById('setMassageFeeRange').value.trim(),
    doctors:             [],
    availability:        {}
  };

  // Collect Doctors
  const docRows = document.querySelectorAll('#doctorsEditorContainer .doctor-row');
  docRows.forEach(row => {
    const tagsStr = row.querySelector('.doc-tags').value.trim();
    const tags = tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(Boolean) : [];
    payload.doctors.push({
      name:        row.querySelector('.doc-name').value.trim(),
      phone:       row.querySelector('.doc-phone').value.trim(),
      degree:      row.querySelector('.doc-degree').value.trim(),
      experience:  row.querySelector('.doc-experience').value.trim(),
      tags:        tags,
      badge:       row.querySelector('.doc-badge').value.trim(),
      description: row.querySelector('.doc-description').value.trim()
    });
  });

  const tbody = document.getElementById('availabilityTbody');
  if (tbody) {
    daysOfWeek.forEach(day => {
      const isWorking = tbody.querySelector(`.avail-working[data-day="${day}"]`).checked;
      const start = tbody.querySelector(`.avail-start[data-day="${day}"]`).value;
      const end = tbody.querySelector(`.avail-end[data-day="${day}"]`).value;
      payload.availability[day] = { isWorking, start, end };
    });
  }

  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      showAdminToast('Settings updated successfully!', 'success');
    } else {
      showAdminToast('Failed to update settings.', 'danger');
    }
  } catch (err) {
    showAdminToast('Network error while saving settings.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
});

// ── Therapies Form Submission ─────────────────────────
document.getElementById('therapiesForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('saveTherapiesBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Saving...`;

  const payload = {
    therapies: []
  };

  // Collect Therapies
  const therapyRows = document.querySelectorAll('#therapiesEditorContainer .therapy-row');
  therapyRows.forEach(row => {
    payload.therapies.push({
      title:       row.querySelector('.therapy-title').value.trim(),
      description: row.querySelector('.therapy-desc').value.trim(),
      image:       row.querySelector('.therapy-image-url').value.trim()
    });
  });

  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      showAdminToast('Therapies updated successfully!', 'success');
    } else {
      showAdminToast('Failed to update therapies.', 'danger');
    }
  } catch (err) {
    showAdminToast('Network error while saving therapies.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
});

// ── Services Form Submission ──────────────────────────
document.getElementById('servicesForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('saveServicesBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Saving...`;

  const payload = {
    services: []
  };

  // Collect Services
  const serviceRows = document.querySelectorAll('#servicesEditorContainer .service-row');
  serviceRows.forEach(row => {
    payload.services.push({
      name:        row.querySelector('.service-name').value.trim(),
      icon:        row.querySelector('.service-icon').value.trim(),
      fee:         parseInt(row.querySelector('.service-fee').value, 10) || 0,
      hasFee:      row.querySelector('.service-has-fee').checked,
      description: row.querySelector('.service-desc').value.trim()
    });
  });

  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      showAdminToast('Services updated successfully!', 'success');
    } else {
      showAdminToast('Failed to update services.', 'danger');
    }
  } catch (err) {
    showAdminToast('Network error while saving services.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
});

// ── Helpers ───────────────────────────────────────────
function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }); }
  catch { return d; }
}

function downloadFile(content, filename, mime) {
  const a   = document.createElement('a');
  a.href    = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = filename;
  a.click();
}

function showAdminToast(msg, type = 'success') {
  const colors = { success:'#12b76a', danger:'#ef4444', info:'#1a5fa8' };
  const t = document.createElement('div');
  t.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;background:${colors[type]||colors.info};
    color:#fff;padding:13px 20px;border-radius:10px;font-size:.88rem;font-weight:500;
    box-shadow:0 6px 20px rgba(0,0,0,.2);display:flex;align-items:center;gap:8px;`;
  t.innerHTML = `<i class="bi bi-check-circle-fill"></i>${msg}`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ── Init ──────────────────────────────────────────────
fetchAppointments();
setInterval(fetchAppointments, 30000); // auto-refresh every 30s
