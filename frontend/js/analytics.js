/* analytics.js – Admin Analytics Module */
'use strict';

let analyticsCharts = {};

async function loadAnalytics() {
  try {
    const [apptRes, patRes] = await Promise.all([
      fetch('/api/appointments'),
      fetch('/api/patients')
    ]);
    const apptData = await apptRes.json();
    const patData  = await patRes.json();

    const appointments = apptData.appointments || [];
    const patients     = patData.patients       || [];

    renderAnalyticsCards(appointments, patients);
    renderMonthlyChart(appointments);
    renderTreatmentChart(appointments);
    renderPatientGrowthChart(patients);
    renderRecoveryChart(patients);
  } catch (e) {
    console.error('Analytics load error:', e);
  }
}

// ── Summary Cards ─────────────────────────────────────
function renderAnalyticsCards(appointments, patients) {
  const today     = new Date().toISOString().split('T')[0];
  const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0,0,0,0);

  const totalAppts      = appointments.length;
  const completedAppts  = appointments.filter(a => a.status === 'completed').length;
  const totalPatients   = patients.length;
  const newThisMonth    = patients.filter(p => new Date(p.createdAt) >= thisMonth).length;
  const todayAppts      = appointments.filter(a => (a.preferredDate||'').startsWith(today)).length;

  // Average recovery
  let totalRec = 0, recCount = 0;
  patients.forEach(p => {
    const r = p.recovery || {};
    if (r.painBefore > 0) {
      totalRec += Math.max(0, ((r.painBefore - (r.painCurrent||0)) / r.painBefore) * 100);
      recCount++;
    }
  });
  const avgRecovery = recCount > 0 ? Math.round(totalRec / recCount) : 0;

  setEl('anTotalAppts',     totalAppts);
  setEl('anCompleted',      completedAppts);
  setEl('anTotalPatients',  totalPatients);
  setEl('anNewPatients',    newThisMonth);
  setEl('anTodayAppts',     todayAppts);
  setEl('anAvgRecovery',    `${avgRecovery}%`);
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── Monthly Appointments Bar Chart ───────────────────
function renderMonthlyChart(appointments) {
  const ctx = document.getElementById('chartMonthly');
  if (!ctx) return;

  const counts = {};
  const last6  = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key   = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const label = d.toLocaleDateString('en-IN', { month:'short', year:'2-digit' });
    counts[key] = 0;
    last6.push({ key, label });
  }

  appointments.forEach(a => {
    const key = (a.preferredDate || a.createdAt || '').slice(0,7);
    if (counts[key] !== undefined) counts[key]++;
  });

  if (analyticsCharts.monthly) analyticsCharts.monthly.destroy();
  analyticsCharts.monthly = new Chart(ctx, {
    type: 'bar',
    data: {
      labels:   last6.map(x => x.label),
      datasets: [{
        label:           'Appointments',
        data:            last6.map(x => counts[x.key]),
        backgroundColor: 'rgba(26,95,168,0.15)',
        borderColor:     '#1a5fa8',
        borderWidth:     2,
        borderRadius:    8,
        borderSkipped:   false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ` ${ctx.raw} appointments` } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f0f4f8' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// ── Treatment Type Pie Chart ──────────────────────────
function renderTreatmentChart(appointments) {
  const ctx = document.getElementById('chartTreatments');
  if (!ctx) return;

  const counts = {};
  appointments.forEach(a => {
    const t = a.treatment || 'Other';
    counts[t] = (counts[t] || 0) + 1;
  });

  const sorted  = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, 7);
  const colors  = ['#1a5fa8','#0eb8a9','#12b76a','#f59e0b','#ef4444','#8b5cf6','#ec4899'];

  if (analyticsCharts.treatment) analyticsCharts.treatment.destroy();
  analyticsCharts.treatment = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels:   sorted.map(x => x[0]),
      datasets: [{
        data:            sorted.map(x => x[1]),
        backgroundColor: colors,
        borderWidth:     3,
        borderColor:     '#fff',
        hoverOffset:     6
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { size: 11 }, padding: 14, boxWidth: 14, boxHeight: 14 }
        }
      }
    }
  });
}

// ── Patient Growth Line Chart ─────────────────────────
function renderPatientGrowthChart(patients) {
  const ctx = document.getElementById('chartPatientGrowth');
  if (!ctx) return;

  const last6  = [];
  const counts = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key   = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const label = d.toLocaleDateString('en-IN', { month:'short', year:'2-digit' });
    counts[key] = 0;
    last6.push({ key, label });
  }

  patients.forEach(p => {
    const key = (p.createdAt || '').slice(0,7);
    if (counts[key] !== undefined) counts[key]++;
  });

  // Cumulative
  let running = 0;
  const cumulative = last6.map(x => { running += counts[x.key]; return running; });

  if (analyticsCharts.growth) analyticsCharts.growth.destroy();
  analyticsCharts.growth = new Chart(ctx, {
    type: 'line',
    data: {
      labels:   last6.map(x => x.label),
      datasets: [{
        label:            'Total Patients',
        data:             cumulative,
        borderColor:      '#0eb8a9',
        backgroundColor:  'rgba(14,184,169,0.08)',
        pointBackgroundColor: '#0eb8a9',
        pointRadius:      5,
        tension:          0.4,
        fill:             true
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f0f4f8' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// ── Recovery Progress Bar Chart ───────────────────────
function renderRecoveryChart(patients) {
  const ctx = document.getElementById('chartRecovery');
  if (!ctx) return;

  const withData = patients.filter(p => p.recovery && p.recovery.painBefore > 0).slice(0, 8);
  if (!withData.length) {
    const wrap = ctx.parentElement;
    if (wrap) wrap.innerHTML = '<p class="text-muted text-center py-4 small">No recovery data available yet.</p>';
    return;
  }

  const labels = withData.map(p => p.name.split(' ')[0]);
  const before = withData.map(p => p.recovery.painBefore  || 0);
  const after  = withData.map(p => p.recovery.painCurrent || 0);

  if (analyticsCharts.recovery) analyticsCharts.recovery.destroy();
  analyticsCharts.recovery = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label:           'Pain Before',
          data:            before,
          backgroundColor: 'rgba(239,68,68,0.18)',
          borderColor:     '#ef4444',
          borderWidth:     2,
          borderRadius:    6
        },
        {
          label:           'Pain Current',
          data:            after,
          backgroundColor: 'rgba(18,183,106,0.18)',
          borderColor:     '#12b76a',
          borderWidth:     2,
          borderRadius:    6
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 10, ticks: { stepSize: 2 }, grid: { color: '#f0f4f8' } },
        x: { grid: { display: false } }
      },
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 14 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.raw}/10` } }
      }
    }
  });
}
