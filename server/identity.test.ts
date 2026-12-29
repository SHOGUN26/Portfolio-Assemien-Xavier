import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openDb, readContent, writeContent } from './db.ts'
import { DEFAULT_CONTENT } from './defaults.ts'
import { seedDatabase } from './seed.ts'

// Variantes de l'ancien nom ; « ASSEMIEN XAVIER AIMÉ RUFIN » est le nom officiel.
const OLD_NAME = /Emerufin|Xavier\s+Assemien|Assemien\s+Xavier(?!\s+Aim[ée]\s+Rufin)/i

test('identité : nom officiel dans les contenus par défaut et migration des contenus enregistrés', () => {
  const official = 'ASSEMIEN XAVIER AIMÉ RUFIN'
  const defaults = JSON.stringify(DEFAULT_CONTENT)
  assert.equal(DEFAULT_CONTENT.profile.fullName, official)
  assert.ok(!OLD_NAME.test(defaults), 'aucune ancienne variante dans les contenus par défaut')
  assert.match(DEFAULT_CONTENT.profile.aboutLead, /ASSEMIEN XAVIER AIMÉ RUFIN/)
  assert.match(DEFAULT_CONTENT.profile.footerText, /ASSEMIEN XAVIER AIMÉ RUFIN/)
  assert.match(DEFAULT_CONTENT.profile.legalText, /ASSEMIEN XAVIER AIMÉ RUFIN/)
  assert.match(DEFAULT_CONTENT.profile.seoDescription, /ASSEMIEN XAVIER AIMÉ RUFIN/)
  assert.equal(DEFAULT_CONTENT.profile.alias, 'AFRO DEV')

  const db = openDb(':memory:')
  try {
    // Simule une base existante contenant l'ancien nom à plusieurs endroits.
    writeContent(db, 'profile', {
      ...DEFAULT_CONTENT.profile,
      fullName: 'ASSEMIEN Xavier Aimé Rufin',
      heroPortraitAlt: 'Portrait de ASSEMIEN XAVIER EMERUFIN, alias AFRO DEV',
      aboutLead: "Je m'appelle Xavier Aimé Rufin Assemien. Sous le nom d'AFRO DEV, je conçois des applications.",
      aboutParagraphs: [
        'Assemien Xavier conçoit des applications web.',
        'Xavier Assemien accompagne ses clients.',
        `${official}, alias AFRO DEV, reste inchangé.`,
      ],
      footerText: 'AFRO DEV — le portfolio de Xavier Aimé Rufin Assemien, développeur web full-stack.',
      legalText: 'Ce site est le portfolio personnel de ASSEMIEN Xavier Aimé Rufin, exerçant sous le nom AFRO DEV.',
      seoDescription: 'Portfolio de ASSEMIEN Xavier Aimé Rufin (AFRO DEV), développeur web full-stack.',
      email: 'xavierassemien49@gmail.com',
    })

    const seed = { adminEmail: 'admin@test.local', adminPassword: 'mot-de-passe-initial-123' }
    seedDatabase(db, seed)
    const migrated = readContent(db, 'profile')!
    assert.equal(migrated.fullName, official)
    assert.equal(migrated.heroPortraitAlt, `Portrait de ${official}, alias AFRO DEV`)
    assert.equal(migrated.aboutLead, `Je m'appelle ${official}. Sous le nom d'AFRO DEV, je conçois des applications.`)
    assert.deepEqual(migrated.aboutParagraphs, [
      `${official} conçoit des applications web.`,
      `${official} accompagne ses clients.`,
      `${official}, alias AFRO DEV, reste inchangé.`,
    ])
    assert.equal(migrated.footerText, `AFRO DEV — le portfolio de ${official}, développeur web full-stack.`)
    assert.equal(migrated.legalText, `Ce site est le portfolio personnel de ${official}, exerçant sous le nom AFRO DEV.`)
    assert.equal(migrated.seoDescription, `Portfolio de ${official} (AFRO DEV), développeur web full-stack.`)
    // L'adresse e-mail (donnée de contact) n'est pas un nom affiché : elle reste intacte.
    assert.equal(migrated.email, 'xavierassemien49@gmail.com')
    assert.ok(!OLD_NAME.test(JSON.stringify(migrated)))

    // Idempotence : un second démarrage ne modifie ni ne duplique rien.
    seedDatabase(db, seed)
    assert.deepEqual(readContent(db, 'profile'), migrated)
  } finally {
    db.close()
  }
})
