/**
 * prisma/seed.js
 * Seeds the default Admin login account into Neon PostgreSQL.
 * Run once after migrating: npm run prisma:seed   (or: node prisma/seed.js)
 */
'use strict';

require('dotenv').config();
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const SEED_ADMIN = {
  name: 'Dr. M.A. Rafiq',
  email: (process.env.ADMIN_EMAIL || 'marafiq907@gmail.com').toLowerCase(),
  password: process.env.ADMIN_PASSWORD || 'rafiq@907',
};

async function main() {
  const existing = await prisma.admin.findUnique({ where: { email: SEED_ADMIN.email } });
  if (existing) {
    console.log(`ℹ️   Admin already exists: ${SEED_ADMIN.email}`);
  } else {
    const passwordHash = await bcrypt.hash(SEED_ADMIN.password, 12);
    const admin = await prisma.admin.create({
      data: { name: SEED_ADMIN.name, email: SEED_ADMIN.email, passwordHash },
    });

    console.log('\n✅  Admin account created successfully!');
    console.log('─'.repeat(40));
    console.log(`   Name     : ${admin.name}`);
    console.log(`   Email    : ${admin.email}`);
    console.log(`   Password : ${SEED_ADMIN.password}`);
    console.log('─'.repeat(40));
    console.log('\n🔑  Login at: /admin-login\n');
  }

  // Seed default Settings row too, so /api/settings has data immediately
  const settingsExists = await prisma.settings.findFirst();
  if (!settingsExists) {
    await prisma.settings.create({
      data: {
        doctors: JSON.stringify([
          {
            name: 'Dr. M.A. Rafiq',
            phone: '9032116391',
            degree: 'Bachelor of Physiotherapy (B.P.T.)',
            description: 'With over 10 years of experience, Dr. Rafiq specialises in neurological rehabilitation, musculoskeletal therapy and post-operative recovery. His patient-first approach ensures personalised, evidence-based care.',
            experience: '10+ Years Exp.',
            tags: ['10+ Years Exp.', 'Neuro Rehab', 'Orthopaedic'],
            badge: 'Registered & Certified',
          },
          {
            name: 'Dr. Shahid Ali',
            phone: '9110733993',
            degree: 'Bachelor of Physiotherapy (B.P.T.)',
            description: 'Dr. Shahid Ali brings expertise in sports physiotherapy, pain management and advanced electrotherapy techniques. He is dedicated to helping patients of all ages achieve optimal physical health.',
            experience: '5+ Years Exp.',
            tags: ['Sports Physio', 'Electrotherapy', 'Pain Management'],
            badge: 'Registered & Certified'
          }
        ]),
        therapies: JSON.stringify([
          { title: 'IFT Therapy', image: 'images/ift_therapy.webp', description: 'Uses gentle electrical currents to relieve deep pain, reduce swelling, and speed up muscle recovery.' },
          { title: 'Ultrasound Therapy', image: 'images/ultra_sound_therapy.jpg', description: 'Uses sound waves to heal deep tissues like muscles and tendons. Great for reducing joint pain and treating soft tissue injuries.' },
          { title: 'Vacuum Cupping', image: 'images/cupping_therapy.webp', description: 'Uses suction cups to release muscle tension and improve blood flow. Highly effective for relieving back pain and stiff muscles.' },
          { title: 'Personalised Care', image: 'images/personalised_care.webp', description: 'We create custom rehab plans for each patient, using exercises and hands-on therapy to ensure a fast and safe recovery.' },
          { title: 'Modern Clinic', image: 'images/clinic_room.webp', description: 'Our clean and spacious clinic is fully equipped with modern exercise and rehabilitation equipment to support your healing.' }
        ]),
        services: JSON.stringify([
          { name: 'Paralysis', icon: 'bi-person-arms-up', description: 'Specialised rehabilitation programs to restore motor function and improve quality of life for paralysis patients.', fee: 500, hasFee: true },
          { name: 'Polio', icon: 'bi-activity', description: 'Targeted therapy to strengthen weakened muscles and improve mobility in post-polio syndrome patients.', fee: 0, hasFee: false },
          { name: 'Neck Pain', icon: 'bi-arrow-up-circle', description: 'Manual therapy and cervical exercises to relieve neck pain, stiffness and related headaches effectively.', fee: 0, hasFee: false },
          { name: 'Back Pain', icon: 'bi-body-text', description: 'Evidence-based treatment for acute and chronic back pain including lumbar mobilisation and core strengthening.', fee: 0, hasFee: false },
          { name: 'Knee Pain (O.A.)', icon: 'bi-bandaid', description: 'Effective management of osteoarthritis, ligament injuries and post-surgical knee rehabilitation.', fee: 400, hasFee: true },
          { name: 'Facial Palsy', icon: 'bi-emoji-neutral', description: "Neuromuscular re-education and facial exercises for Bell's palsy and other facial nerve conditions.", fee: 0, hasFee: false },
          { name: 'Nerve Injuries', icon: 'bi-lightning-charge', description: 'Comprehensive nerve rehabilitation using electrotherapy, sensory re-education and progressive exercises.', fee: 0, hasFee: false },
          { name: "Parkinson's", icon: 'bi-hand-index-thumb', description: "Balance training, gait therapy and LSVT-based exercises to manage Parkinson's disease symptoms.", fee: 0, hasFee: false },
          { name: 'Rheumatoid Arthritis', icon: 'bi-lungs', description: 'Joint protection strategies, hydrotherapy and tailored exercises to manage rheumatoid arthritis pain.', fee: 0, hasFee: false },
          { name: 'Cervical Spondylosis', icon: 'bi-arrows-vertical', description: 'Traction, mobilisation and strengthening exercises for cervical spondylosis and disc-related issues.', fee: 600, hasFee: true },
          { name: 'Lumbar Spondylosis', icon: 'bi-spine', description: 'Postural correction, lumbar stabilisation and pain management for lumbar spondylosis conditions.', fee: 600, hasFee: true },
          { name: 'Fractures & Post-Op', icon: 'bi-plus-circle', description: 'Accelerated recovery protocols for fractures and post-operative traumatic cases to restore full function.', fee: 500, hasFee: true }
        ]),
        availability: JSON.stringify({
          monday: { isWorking: true, start: '09:00', end: '21:00' },
          tuesday: { isWorking: true, start: '09:00', end: '21:00' },
          wednesday: { isWorking: true, start: '09:00', end: '21:00' },
          thursday: { isWorking: true, start: '09:00', end: '21:00' },
          friday: { isWorking: true, start: '09:00', end: '21:00' },
          saturday: { isWorking: true, start: '09:00', end: '21:00' },
          sunday: { isWorking: true, start: '09:00', end: '21:00' },
        }),
      },
    });
    console.log('✅  Default Settings row created.\n');
  }
}

main()
  .catch((err) => {
    console.error('❌  Seed error:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
