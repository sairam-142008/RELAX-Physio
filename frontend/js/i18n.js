/* i18n.js – Multi-language Support (Admin + Public Site) */
'use strict';

const TRANSLATIONS = {
  en: {
    // Navbar
    'nav.home':         'Home',
    'nav.about':        'About Us',
    'nav.offerings':    'Our Offerings',
    'nav.therapies':    'Therapies Offered',
    'nav.services':     'Services Offered',
    'nav.reviews':      'Reviews',
    'nav.faq':          'FAQ',
    'nav.contact':      'Contact',
    'nav.book':         'Book Appointment',

    // Hero
    'hero.title1':      'Restore Movement,',
    'hero.title2':      'Relieve Pain',
    'hero.desc':        'Expert physiotherapy treatment by Dr. M.A. Rafiq & Dr. Shahid Ali (B.P.T.) — helping patients in Bhongir, Bibi Nagar & Nalgonda regain strength, mobility and quality of life.',
    'hero.book':        'Book Appointment',
    'hero.call':        'Call Now',
    'hero.whatsapp':    'WhatsApp',

    // Stats
    'stat.patients':    'Happy Patients',
    'stat.experience':  'Years Experience',
    'stat.treatments':  'Treatments',

    // Appointment form
    'form.title':       'Book Your Appointment',
    'form.name':        'Full Name',
    'form.phone':       'Phone Number',
    'form.email':       'Email (Optional)',
    'form.age':         'Age',
    'form.gender':      'Gender',
    'form.address':     'Address',
    'form.treatment':   'Treatment Required',
    'form.type':        'Appointment Type',
    'form.date':        'Preferred Date',
    'form.time':        'Preferred Time',
    'form.notes':       'Additional Notes',
    'form.submit':      'Book Appointment',
    'form.male':        'Male',
    'form.female':      'Female',
    'form.other':       'Other',
    'form.home':        'Home Consultation',
    'form.centre':      'Therapy Centre',

    // Section headings
    'sec.about':        'About Us',
    'sec.therapies':    'Therapies We Offer',
    'sec.services':     'Our Services',
    'sec.testimonials': 'Patient Reviews',
    'sec.faq':          'Frequently Asked Questions',
    'sec.contact':      'Contact Us',
    'sec.appointment':  'Book an Appointment',
  },

  te: {
    // Navbar
    'nav.home':         'హోమ్',
    'nav.about':        'మా గురించి',
    'nav.offerings':    'మా సేవలు',
    'nav.therapies':    'చికిత్సలు',
    'nav.services':     'సేవలు',
    'nav.reviews':      'సమీక్షలు',
    'nav.faq':          'తరచుగా అడిగే ప్రశ్నలు',
    'nav.contact':      'సంప్రదించండి',
    'nav.book':         'అపాయింట్‌మెంట్ బుక్ చేయండి',

    // Hero
    'hero.title1':      'కదలికను పునరుద్ధరించండి,',
    'hero.title2':      'నొప్పిని తగ్గించండి',
    'hero.desc':        'Dr. M.A. రఫీక్ & Dr. షాహిద్ అలీ (B.P.T.) చేత నిపుణ ఫిజియోథెరపీ చికిత్స — భువనగిరి, బీబీనగర్ & నల్గొండలో రోగులకు బలం, చలనశీలత మరియు జీవన నాణ్యతను తిరిగి పొందేందుకు సహాయం.',
    'hero.book':        'అపాయింట్‌మెంట్ బుక్ చేయండి',
    'hero.call':        'ఇప్పుడు కాల్ చేయండి',
    'hero.whatsapp':    'వాట్సాప్',

    // Stats
    'stat.patients':    'సంతుష్ట రోగులు',
    'stat.experience':  'సంవత్సరాల అనుభవం',
    'stat.treatments':  'చికిత్సలు',

    // Appointment form
    'form.title':       'మీ అపాయింట్‌మెంట్ బుక్ చేయండి',
    'form.name':        'పూర్తి పేరు',
    'form.phone':       'ఫోన్ నంబర్',
    'form.email':       'ఇమెయిల్ (ఐచ్ఛికం)',
    'form.age':         'వయసు',
    'form.gender':      'లింగం',
    'form.address':     'చిరునామా',
    'form.treatment':   'అవసరమైన చికిత్స',
    'form.type':        'అపాయింట్‌మెంట్ రకం',
    'form.date':        'ప్రాధాన్య తేదీ',
    'form.time':        'ప్రాధాన్య సమయం',
    'form.notes':       'అదనపు గమనికలు',
    'form.submit':      'అపాయింట్‌మెంట్ బుక్ చేయండి',
    'form.male':        'పురుషుడు',
    'form.female':      'స్త్రీ',
    'form.other':       'ఇతర',
    'form.home':        'గృహ సంప్రదింపు',
    'form.centre':      'థెరపీ సెంటర్',

    // Section headings
    'sec.about':        'మా గురించి',
    'sec.therapies':    'మేము అందించే చికిత్సలు',
    'sec.services':     'మా సేవలు',
    'sec.testimonials': 'రోగుల సమీక్షలు',
    'sec.faq':          'తరచుగా అడిగే ప్రశ్నలు',
    'sec.contact':      'సంప్రదించండి',
    'sec.appointment':  'అపాయింట్‌మెంట్ బుక్ చేయండి',
  },

  hi: {
    // Navbar
    'nav.home':         'होम',
    'nav.about':        'हमारे बारे में',
    'nav.offerings':    'हमारी सेवाएं',
    'nav.therapies':    'उपचार',
    'nav.services':     'सेवाएं',
    'nav.reviews':      'समीक्षाएं',
    'nav.faq':          'अक्सर पूछे जाने वाले प्रश्न',
    'nav.contact':      'संपर्क करें',
    'nav.book':         'अपॉइंटमेंट बुक करें',

    // Hero
    'hero.title1':      'गतिशीलता बहाल करें,',
    'hero.title2':      'दर्द से राहत पाएं',
    'hero.desc':        'Dr. M.A. रफ़ीक़ और Dr. शाहिद अली (B.P.T.) द्वारा विशेषज्ञ फिजियोथेरेपी उपचार — भोंगीर, बीबीनगर और नलगोंडा में मरीजों को शक्ति, गतिशीलता और जीवन की गुणवत्ता वापस पाने में मदद।',
    'hero.book':        'अपॉइंटमेंट बुक करें',
    'hero.call':        'अभी कॉल करें',
    'hero.whatsapp':    'व्हाट्सऐप',

    // Stats
    'stat.patients':    'संतुष्ट मरीज',
    'stat.experience':  'वर्षों का अनुभव',
    'stat.treatments':  'उपचार',

    // Appointment form
    'form.title':       'अपना अपॉइंटमेंट बुक करें',
    'form.name':        'पूरा नाम',
    'form.phone':       'फोन नंबर',
    'form.email':       'ईमेल (वैकल्पिक)',
    'form.age':         'आयु',
    'form.gender':      'लिंग',
    'form.address':     'पता',
    'form.treatment':   'आवश्यक उपचार',
    'form.type':        'अपॉइंटमेंट का प्रकार',
    'form.date':        'पसंदीदा तारीख',
    'form.time':        'पसंदीदा समय',
    'form.notes':       'अतिरिक्त नोट्स',
    'form.submit':      'अपॉइंटमेंट बुक करें',
    'form.male':        'पुरुष',
    'form.female':      'महिला',
    'form.other':       'अन्य',
    'form.home':        'घरेलू परामर्श',
    'form.centre':      'थेरेपी सेंटर',

    // Section headings
    'sec.about':        'हमारे बारे में',
    'sec.therapies':    'हमारे द्वारा प्रदान किए जाने वाले उपचार',
    'sec.services':     'हमारी सेवाएं',
    'sec.testimonials': 'मरीज़ों की समीक्षाएं',
    'sec.faq':          'अक्सर पूछे जाने वाले प्रश्न',
    'sec.contact':      'संपर्क करें',
    'sec.appointment':  'अपॉइंटमेंट बुक करें',
  }
};

let currentLang = localStorage.getItem('relax_lang') || 'en';

function t(key) {
  return (TRANSLATIONS[currentLang] || TRANSLATIONS.en)[key] || TRANSLATIONS.en[key] || key;
}

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('relax_lang', lang);

  // Update all elements with data-i18n attribute
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.placeholder = val;
    } else if (el.tagName === 'OPTION') {
      el.textContent = val;
    } else {
      el.textContent = val;
    }
  });

  // Update language switcher buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
}

// Auto-apply on page load
document.addEventListener('DOMContentLoaded', () => {
  applyLanguage(currentLang);
});
