import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { collection, doc, getDoc, getFirestore, serverTimestamp, writeBatch } from 'firebase/firestore'
import { seedEducation, seedExperience, seedProfile, seedProjects, seedSkills } from '../src/data/seed'

/**
 * One-off script: writes the sample content to Firestore as the owner.
 * Run with:  npm run seed          (refuses to overwrite existing content)
 *            npm run seed -- --force   (overwrites the seeded documents)
 */

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name} in .env`)
  return value
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function main() {
  const force = process.argv.includes('--force')

  const app = initializeApp({
    apiKey: requireEnv('VITE_FIREBASE_API_KEY'),
    authDomain: requireEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: requireEnv('VITE_FIREBASE_PROJECT_ID'),
    appId: requireEnv('VITE_FIREBASE_APP_ID'),
  })
  const auth = getAuth(app)
  const db = getFirestore(app)

  // Public read is allowed by the rules, so this check needs no sign-in.
  const existing = await getDoc(doc(db, 'profile', 'main'))
  if (existing.exists() && !force) {
    console.log('Content already exists. Nothing written. Use "npm run seed -- --force" to overwrite.')
    return
  }

  const credential = await signInWithEmailAndPassword(
    auth,
    requireEnv('SEED_OWNER_EMAIL'),
    requireEnv('SEED_OWNER_PASSWORD'),
  )
  const uid = credential.user.uid
  console.log(`Signed in as owner (${uid}).`)

  const batch = writeBatch(db)

  batch.set(doc(db, 'profile', 'main'), { ...seedProfile, updatedAt: serverTimestamp() })

  seedSkills.forEach((skill) => {
    batch.set(doc(db, 'skills', slugify(skill.name)), skill)
  })

  seedEducation.forEach((item, i) => {
    batch.set(doc(db, 'education', `edu-${i + 1}`), item)
  })

  seedExperience.forEach((item, i) => {
    batch.set(doc(db, 'experience', `exp-${i + 1}`), item)
  })

  seedProjects.forEach((project) => {
    batch.set(doc(db, 'projects', project.slug), {
      ...project,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })

  // The seeding itself is a change, so it gets an audit record in the same batch.
  batch.set(doc(collection(db, 'auditLogs')), {
    timestamp: serverTimestamp(),
    actorUid: uid,
    action: 'create',
    entityType: 'config',
    entityId: 'seed',
    summary: `Seeded sample content: ${seedProjects.length} projects, ${seedSkills.length} skills, profile, education and experience`,
  })

  await batch.commit()
  console.log('Done. Sample content and one audit record written.')

  await signOut(auth)
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seed failed:', error instanceof Error ? error.message : error)
    process.exit(1)
  })