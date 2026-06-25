/* ===================================================
   RELAX Physiotherapy Centre – Main JavaScript
   Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T.
=================================================== */
'use strict';

// ── Navbar scroll effect ──────────────────────────────
const mainNav = document.getElementById('mainNav');
window.addEventListener('scroll', () => {
  mainNav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ── Dynamic Settings Loader ─────────────────────────
let globalWhatsappNumber = '919032116391';

function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function fetchAndApplySettings() {
  try {
    const res = await fetch('/api/settings');
    if (!res.ok) return;
    const settings = await res.json();
    globalWhatsappNumber = settings.whatsappNumber;
    
    // Texts
    document.querySelectorAll('.dyn-phone-1').forEach(el => el.textContent = settings.primaryPhone);
    document.querySelectorAll('.dyn-phone-2').forEach(el => el.textContent = settings.secondaryPhone);
    document.querySelectorAll('.dyn-email').forEach(el => el.textContent = settings.email);
    document.querySelectorAll('.dyn-addr-1').forEach(el => el.textContent = settings.addressLine1);
    document.querySelectorAll('.dyn-addr-2').forEach(el => el.textContent = settings.addressLine2);
    
    // Links
    document.querySelectorAll('.dyn-phone-1-link').forEach(el => el.href = `tel:${settings.primaryPhone}`);
    document.querySelectorAll('.dyn-phone-2-link').forEach(el => el.href = `tel:${settings.secondaryPhone}`);
    document.querySelectorAll('.dyn-whatsapp-link').forEach(el => el.href = `https://wa.me/${settings.whatsappNumber}`);
    document.querySelectorAll('.dyn-email-link').forEach(el => el.href = `mailto:${settings.email}`);
    if (settings.instagramUrl) {
      document.querySelectorAll('.dyn-instagram-link').forEach(el => el.href = settings.instagramUrl);
    }
    
    // Map
    document.querySelectorAll('.dyn-map-iframe').forEach(el => el.src = settings.mapEmbedUrl);

    // Dynamic Fees
    document.querySelectorAll('.dyn-fee-home').forEach(el => el.textContent = settings.homeConsultationFee || '800');
    document.querySelectorAll('.dyn-fee-centre').forEach(el => el.textContent = settings.therapyCentreFee || '400');
    document.querySelectorAll('.dyn-fee-massage').forEach(el => el.textContent = settings.massageFeeRange || '500 - 2000');

    // Dynamic Treatment Options in Appointment Form
    const treatmentSelect = document.getElementById('treatmentRequired');
    if (treatmentSelect && settings.services && settings.services.length) {
      const defaultOption = treatmentSelect.options[0] ? treatmentSelect.options[0].outerHTML : '<option value="">Select Treatment</option>';
      treatmentSelect.innerHTML = defaultOption + settings.services.map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('');
      selectDefaultTreatment();
    } else if (treatmentSelect) {
      selectDefaultTreatment();
    }

    // Dynamic Doctors
    const docContainer = document.getElementById('dyn-doctors-container');
    if (docContainer && settings.doctors && settings.doctors.length) {
      docContainer.innerHTML = settings.doctors.map((d, index) => {
        const align = index % 2 === 0 ? 'fade-right' : 'fade-left';
        const avatarClass = index % 2 === 0 ? '' : 'dc-avatar-2';
        const badgeClass = index % 2 === 0 ? '' : 'dc-badge-2';
        const tagsHTML = (d.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('');
        return `
          <div class="col-md-6 col-lg-5" data-aos="${align}">
            <div class="doctor-card">
              <div class="dc-avatar ${avatarClass}"><i class="bi bi-person-fill"></i></div>
              <div class="dc-body">
                <h4>${esc(d.name)}</h4>
                <p class="dc-phone"><i class="bi bi-telephone-fill"></i> ${esc(d.phone)}</p>
                <span class="dc-degree">${esc(d.degree)}</span>
                <p class="dc-desc">${esc(d.description)}</p>
                <div class="dc-tags">
                  ${tagsHTML}
                </div>
              </div>
              <div class="dc-badge ${badgeClass}"><i class="bi bi-patch-check-fill"></i> ${esc(d.badge || 'Registered & Certified')}</div>
            </div>
          </div>
        `;
      }).join('');

      // Trigger light scroll reveal observe
      if (window.aosObserver) {
        document.querySelectorAll('#dyn-doctors-container [data-aos]').forEach(el => window.aosObserver.observe(el));
      }
    }

    // Dynamic Therapies Slider
    const therapyContainer = document.getElementById('dyn-therapies-container');
    if (therapyContainer && settings.therapies && settings.therapies.length) {
      therapyContainer.innerHTML = settings.therapies.map(t => `
        <div class="swiper-slide ts-slide">
          <div class="ts-img-wrap"><img src="${esc(t.image)}" alt="${esc(t.title)}" /></div>
          <div class="ts-badge">${esc(t.title)}</div>
          <div class="ts-details">
            <p class="mb-2">${esc(t.description)}</p>
            <a href="#appointment" class="btn btn-sm btn-primary rounded-pill px-3 py-1 fw-bold text-white btn-book-therapy" data-treatment="${esc(t.title)}">Book Now</a>
          </div>
        </div>
      `).join('');

      // Reinitialize Swiper
      if (window.Swiper) {
        const sliderEl = document.querySelector('.therapiesSwiper');
        if (sliderEl) {
          if (sliderEl.swiper) {
            sliderEl.swiper.destroy(true, true);
          }
          new Swiper(".therapiesSwiper", {
            slidesPerView: "auto",
            centeredSlides: true,
            spaceBetween: 0,
            loop: true,
            autoplay: {
              delay: 3000,
              disableOnInteraction: false,
            },
            pagination: { el: ".swiper-pagination", clickable: true },
            navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" },
            on: {
              click: function(swiper) {
                if (swiper.clickedSlide) swiper.slideTo(swiper.clickedIndex);
              }
            }
          });
        }
      }
    }

    // Dynamic Services (index.html + services.html)
    const serviceContainer = document.getElementById('dyn-services-container');
    if (serviceContainer && settings.services && settings.services.length) {
      const isIndexPage = window.location.pathname.endsWith('/') || window.location.pathname.includes('index.html') || window.location.pathname === '/';
      serviceContainer.innerHTML = settings.services.map((s, index) => {
        const delay = (index % 3) * 60;
        const feeHTML = s.hasFee ? `<div class="mt-3 text-primary fw-bold">Fee: ₹${s.fee}</div>` : '';
        const highlightClass = s.name.toLowerCase().includes('fracture') || s.name.toLowerCase().includes('post-op') ? 'sc-highlight' : '';
        // On home page: use JS scroll; on services.html: navigate to index.html with treatment param
        const bookBtn = isIndexPage
          ? `<button class="btn btn-sm btn-outline-primary w-100 rounded-pill py-2 fw-semibold btn-book-service" data-treatment="${esc(s.name)}"><i class="bi bi-calendar-event me-1"></i> Book Appointment</button>`
          : `<a href="index.html?treatment=${encodeURIComponent(s.name)}#appointment" class="btn btn-sm btn-outline-primary w-100 rounded-pill py-2 fw-semibold"><i class="bi bi-calendar-event me-1"></i> Book Appointment</a>`;
        return `
          <div class="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay="${delay}">
            <div class="service-card ${highlightClass} d-flex flex-column justify-content-between h-100">
              <div>
                <div class="sc-icon"><i class="bi ${esc(s.icon)}"></i></div>
                <h5>${esc(s.name)}</h5>
                <p>${esc(s.description)}</p>
                ${feeHTML}
              </div>
              <div class="mt-4">
                ${bookBtn}
              </div>
            </div>
          </div>
        `;
      }).join('');

      if (window.aosObserver) {
        document.querySelectorAll('#dyn-services-container [data-aos]').forEach(el => window.aosObserver.observe(el));
      }
    }

  } catch (err) {
    console.error('Failed to load clinic settings', err);
  }
}

// Run immediately
fetchAndApplySettings();

// ── Set min date ──────────────────────────────────────
const dateInput = document.getElementById('preferredDate');
const timeSelect = document.getElementById('preferredTime');

if (dateInput) {
  const todayStr = new Date().toISOString().split('T')[0];
  dateInput.min = todayStr;
  dateInput.value = todayStr;
}

// Helper: parse "9:00 AM" → 9, "1:00 PM" → 13, "12:00 PM" → 12
function parseSlotHour(slot) {
  const m = slot.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return -1;
  let h = parseInt(m[1], 10);
  const pm = m[3].toUpperCase() === 'PM';
  if (pm && h !== 12) h += 12;
  if (!pm && h === 12) h = 0;
  return h;
}

// ── Lightweight scroll-reveal ─────────────────────────
const aosObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('aos-animated');
      aosObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });
window.aosObserver = aosObserver;
document.querySelectorAll('[data-aos]').forEach(el => aosObserver.observe(el));

// ── Active nav highlight on scroll ───────────────────
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
  navLinks.forEach(l => {
    l.classList.toggle('active', l.getAttribute('href') === `#${current}`);
  });
}, { passive: true });

// ── Smooth scroll for all anchor links ───────────────
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    window.scrollTo({ top: target.offsetTop - 78, behavior: 'smooth' });
    const nc = document.getElementById('navMenu');
    if (nc?.classList.contains('show')) bootstrap.Collapse.getInstance(nc)?.hide();
  });
});

// ── Form data collector ───────────────────────────────
function getFormData() {
  return {
    name:           document.getElementById('patientName').value.trim(),
    phone:          document.getElementById('patientPhone').value.trim(),
    email:          document.getElementById('patientEmail')?.value.trim() || '',
    age:            document.getElementById('patientAge').value.trim(),
    gender:         document.getElementById('patientGender').value,
    treatment:      document.getElementById('treatmentRequired').value,
    appointmentType: document.querySelector('input[name="appointmentType"]:checked')?.value || 'Therapy Centre',
    preferredDate:  document.getElementById('preferredDate').value,
    preferredTime:  document.getElementById('preferredTime').value,
    address:        document.getElementById('patientAddress').value.trim(),
  };
}

// ── Validation ────────────────────────────────────────
function validateForm() {
  let valid = true;
  const d = getFormData();

  const rules = [
    { id: 'patientName',      ok: d.name.length >= 2 },
    { id: 'patientPhone',     ok: /^[6-9]\d{9}$/.test(d.phone) },

    { id: 'patientAge',       ok: d.age && d.age >= 1 && d.age <= 120 },
    { id: 'patientGender',    ok: !!d.gender },
    { id: 'treatmentRequired',ok: !!d.treatment },
    { id: 'preferredDate',    ok: !!d.preferredDate },
    { id: 'preferredTime',    ok: !!d.preferredTime },
  ];

  rules.forEach(r => {
    const el = document.getElementById(r.id);
    el.classList.toggle('is-invalid', !r.ok);
    el.classList.toggle('is-valid',    r.ok);
    if (!r.ok) valid = false;
  });

  return valid;
}

// ── WhatsApp message builder ──────────────────────────
function buildWhatsAppMsg(d) {
  return encodeURIComponent(
`Hello Doctor,

*New Appointment Request* 🏥

*Patient Name:* ${d.name}
*Mobile:* ${d.phone}
${d.email ? `*Email:* ${d.email}\n` : ''}*Age:* ${d.age}
*Gender:* ${d.gender}
${d.address ? `*Address:* ${d.address}\n` : ''}*Treatment:* ${d.treatment}
*Appointment Mode:* ${d.appointmentType || 'Therapy Centre'}
*Preferred Date:* ${fmtDateLong(d.preferredDate)}
*Preferred Time:* ${d.preferredTime}

Please confirm my appointment.
Thank You. 🙏`);
}

function fmtDateLong(s) {
  if (!s) return '';
  try { return new Date(s).toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' }); }
  catch { return s; }
}

function resetForm() {
  document.getElementById('appointmentForm').reset();
  document.querySelectorAll('.is-valid,.is-invalid').forEach(el => {
    el.classList.remove('is-valid','is-invalid');
  });
}

// ── WhatsApp button ───────────────────────────────────
document.getElementById('whatsappBtn')?.addEventListener('click', () => {
  if (!validateForm()) { showToast('Please fill all required fields first.', 'warning'); return; }
  window.open(`https://wa.me/${globalWhatsappNumber}?text=${buildWhatsAppMsg(getFormData())}`, '_blank');
});

// ── Form submit ───────────────────────────────────────
document.getElementById('appointmentForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) { showToast('Please fix the highlighted fields.', 'danger'); return; }

  const btn = document.getElementById('submitBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Submitting…`;

  const d = getFormData();

  try {
    const res  = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    });
    const json = await res.json();

    if (res.ok) {
      showSuccessAndWhatsApp(d);
    } else {
      showToast(json.message || 'Submission failed. Please try again.', 'danger');
    }
  } catch {
    // Backend offline — still send via WhatsApp
    showSuccessAndWhatsApp(d);
  } finally {
    btn.disabled  = false;
    btn.innerHTML = orig;
  }
});

function showSuccessAndWhatsApp(d) {
  new bootstrap.Modal(document.getElementById('successModal')).show();
  setTimeout(() => {
    window.open(`https://wa.me/${globalWhatsappNumber}?text=${buildWhatsAppMsg(d)}`, '_blank');
  }, 900);
  resetForm();
}

// ── Toast helper ──────────────────────────────────────
function showToast(msg, type = 'info') {
  document.getElementById('appToast')?.remove();
  const colors = { info:'#1a5fa8', success:'#12b76a', warning:'#f59e0b', danger:'#ef4444' };
  const icons  = { info:'info-circle', success:'check-circle', warning:'exclamation-triangle', danger:'x-circle' };
  const t = document.createElement('div');
  t.id = 'appToast';
  t.style.cssText = `position:fixed;bottom:90px;right:20px;z-index:9999;background:${colors[type]};color:#fff;
    padding:13px 18px;border-radius:12px;font-size:.88rem;font-weight:500;max-width:300px;
    box-shadow:0 8px 28px rgba(0,0,0,.22);display:flex;align-items:center;gap:10px;
    animation:slideUpToast .3s ease;`;
  if (!document.getElementById('_toastKf')) {
    const s = document.createElement('style');
    s.id = '_toastKf';
    s.textContent = `@keyframes slideUpToast{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}`;
    document.head.appendChild(s);
  }
  t.innerHTML = `<i class="bi bi-${icons[type]}" style="font-size:1.1rem;flex-shrink:0"></i><span>${msg}</span>`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

// ── Dropdown selection helper ────────────────────────
function selectTreatmentByName(treatmentName) {
  const select = document.getElementById('treatmentRequired');
  if (!select) return;

  const decoded = decodeURIComponent(treatmentName);

  let optionExists = false;
  for (let i = 0; i < select.options.length; i++) {
    if (select.options[i].value.toLowerCase() === decoded.toLowerCase()) {
      select.selectedIndex = i;
      optionExists = true;
      break;
    }
  }

  if (!optionExists) {
    const newOpt = new Option(decoded, decoded);
    select.add(newOpt);
    select.value = decoded;
  }

  select.dispatchEvent(new Event('change'));
}

// ── Parse URL params for default treatment ──────────
function selectDefaultTreatment() {
  const urlParams = new URLSearchParams(window.location.search);
  let treatment = urlParams.get('treatment');

  if (!treatment && window.location.hash) {
    const hashParts = window.location.hash.split('?');
    if (hashParts[1]) {
      const hashParams = new URLSearchParams(hashParts[1]);
      treatment = hashParams.get('treatment');
    }
  }

  if (treatment) {
    selectTreatmentByName(treatment);
    // Scroll to appointment section after treatment is selected
    setTimeout(() => {
      const target = document.getElementById('appointment');
      if (target) {
        window.scrollTo({ top: target.offsetTop - 78, behavior: 'smooth' });
      }
    }, 300);
  }
}

// ── Intercept Therapy / Service Book clicks (local smooth scroll)
document.addEventListener('click', (e) => {
  const therapyBtn = e.target.closest('.btn-book-therapy');
  const serviceBtn = e.target.closest('.btn-book-service');
  const bookBtn = therapyBtn || serviceBtn;
  if (bookBtn) {
    e.preventDefault();
    const treatment = bookBtn.getAttribute('data-treatment');
    selectTreatmentByName(treatment);
    const target = document.getElementById('appointment');
    if (target) {
      window.scrollTo({ top: target.offsetTop - 78, behavior: 'smooth' });
    }
  }
});

// ── Dynamic Time Slots ────────────────────────────────
async function fetchAvailableSlots() {
  if (!dateInput || !timeSelect) return;

  const date = dateInput.value;
  if (!date) {
    timeSelect.innerHTML = '<option value="">Select Date First</option>';
    timeSelect.disabled = true;
    return;
  }

  timeSelect.innerHTML = '<option value="">Loading slots...</option>';
  timeSelect.disabled = true;

  try {
    const res = await fetch(`/api/appointments/available-slots?date=${date}`);
    if (!res.ok) throw new Error('Failed to fetch slots');
    const data = await res.json();

    let slots = data.slots || [];

    // If the clinic is closed on this day, show "Closed" message
    if (data.closed) {
      timeSelect.innerHTML = '<option value="">🚫 Clinic Closed on this Day</option>';
      return;
    }

    if (slots.length === 0) {
      timeSelect.innerHTML = '<option value="">Fully Booked</option>';
      return;
    }

    timeSelect.innerHTML = slots.map(slot => `<option value="${slot}">${slot}</option>`).join('');
    timeSelect.disabled = false;
  } catch (err) {
    console.error(err);
    timeSelect.innerHTML = '<option value="">Error loading slots</option>';
  }
}

if (dateInput && timeSelect) {
  dateInput.addEventListener('change', fetchAvailableSlots);
  // Auto-fetch slots on page load for today
  fetchAvailableSlots();
}
