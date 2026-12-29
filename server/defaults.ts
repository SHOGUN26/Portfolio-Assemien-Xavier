import type { Profile, ProjectInput, SiteContent, Skills, Socials, Timeline } from '../shared/schemas.ts'

const defaultProfile: Profile = {
  fullName: 'ASSEMIEN XAVIER AIMÉ RUFIN',
  alias: 'AFRO DEV',
  role: 'Développeur web full-stack',
  heroTitle: 'Des applications web pensées pour *être utilisées.*',
  tagline:
    "Je conçois et développe des applications web claires, robustes et pensées pour durer — de l'interface jusqu'à la base de données.",
  heroNote: 'Disponible pour de nouveaux projets',
  heroPrimaryLabel: 'Découvrir mes projets',
  heroSecondaryLabel: "Discuter d'un projet",
  heroPortrait: '',
  heroPortraitAlt: 'Portrait de ASSEMIEN XAVIER AIMÉ RUFIN, alias AFRO DEV',
  aboutKicker: 'À propos',
  aboutTitle: 'Du besoin réel à une solution *simple* et fiable.',
  aboutLead:
    "Je m'appelle ASSEMIEN XAVIER AIMÉ RUFIN. Sous le nom d'AFRO DEV, je transforme des idées et des besoins concrets en applications web utilisables, maintenables et agréables à parcourir.",
  aboutParagraphs: [
    "Je travaille sur toute la chaîne d'un produit web : conception des interfaces avec React et TypeScript, développement d'API et de bases de données avec Node.js, PostgreSQL ou SQLite, puis mise en ligne et amélioration continue.",
    "Ma vision du développement est simple : la bonne solution est celle que l'on comprend, que l'on peut faire évoluer et qui rend réellement service à ses utilisateurs. Je préfère les architectures lisibles aux effets de mode.",
  ],
  aboutPillars: [
    {
      id: 'pilier-1',
      title: 'Comprendre avant de coder',
      text: 'Je commence par clarifier le besoin, les usages et les contraintes pour éviter de construire la mauvaise chose.',
    },
    {
      id: 'pilier-2',
      title: 'Concevoir simplement',
      text: "Des interfaces lisibles, des parcours directs et une architecture que d'autres développeurs peuvent reprendre.",
    },
    {
      id: 'pilier-3',
      title: 'Livrer et transmettre',
      text: 'Un code organisé, une documentation claire et un accompagnement pour que le projet reste vivant après la livraison.',
    },
  ],
  aboutFocus: ['Applications web', 'API REST & back-end', 'Sites vitrines', 'Interfaces React'],
  projectsKicker: 'Réalisations',
  projectsTitle: 'Des projets pensés pour être *utilisés.*',
  projectsSubtitle:
    "Une sélection de projets personnels et d'applications en cours de développement. Chaque fiche détaille le contexte, les fonctionnalités et les choix techniques.",
  techKicker: 'Environnement technique',
  techTitle: 'Les technologies que je *pratique.*',
  techSubtitle:
    "Langages, frameworks et outils que j'utilise dans mes projets. La liste évolue au rythme de mes apprentissages.",
  timelineKicker: 'Parcours',
  timelineTitle: 'Les étapes de mon *évolution.*',
  timelineSubtitle: 'Quelques repères dans mon parcours de développeur, construits projet après projet.',
  ctaKicker: 'Travaillons ensemble',
  ctaTitle: 'Vous avez une idée, un projet ou un besoin numérique ? Construisons quelque chose *ensemble.*',
  ctaText:
    "Que le besoin soit déjà cadré ou encore à préciser, je vous aide à transformer votre idée en solution concrète, avec des étapes claires et des livrables utiles.",
  ctaBenefits: [
    "Développement d'applications web",
    'Conception de solutions adaptées à vos besoins',
    'Développement de fonctionnalités sur mesure',
    'Accompagnement technique selon la nature du projet',
  ],
  ctaButtonLabel: 'Demander un devis',
  contactTitle: 'Parlons de votre *projet.*',
  contactIntro:
    "Une demande de devis, une idée d'application, une collaboration ou simplement une question technique ? Décrivez votre besoin : je reviens vers vous avec une réponse claire.",
  email: 'xavierassemien49@gmail.com',
  phone: '',
  location: '',
  footerText:
    'AFRO DEV — le portfolio de ASSEMIEN XAVIER AIMÉ RUFIN, développeur web full-stack. Des applications web claires, robustes et pensées pour durer.',
  legalText: `Éditeur du site
Ce site est le portfolio personnel de ASSEMIEN XAVIER AIMÉ RUFIN, exerçant sous le nom AFRO DEV. Pour toute question, vous pouvez utiliser l'adresse e-mail indiquée sur la page Contact.

Hébergement
Les informations relatives à l'hébergeur sont à compléter lors de la mise en ligne du site.

Propriété intellectuelle
L'ensemble des contenus (textes, visuels, code et éléments graphiques) présentés sur ce site est la propriété de son éditeur, sauf mention contraire. Toute reproduction sans autorisation préalable est interdite.

Données personnelles
Les informations transmises via le formulaire de contact (nom, adresse e-mail, sujet, description du projet, budget et délai éventuels) sont utilisées uniquement pour répondre à votre demande. Elles ne sont ni vendues ni cédées à des tiers. Vous pouvez demander leur rectification ou leur suppression en écrivant à l'adresse de contact.

Cookies
Ce site n'utilise aucun cookie publicitaire ni outil de suivi. Un cookie de session strictement nécessaire est utilisé uniquement pour l'espace d'administration.`,
  seoTitle: 'AFRO DEV — Développeur web full-stack',
  seoDescription:
    'Portfolio de ASSEMIEN XAVIER AIMÉ RUFIN (AFRO DEV), développeur web full-stack : applications web, API et sites vitrines.',
}

const defaultSkills: Skills = {
  kicker: 'Environnement technique',
  title: 'Les technologies que je *pratique.*',
  subtitle:
    "Langages, frameworks et outils que j'utilise dans mes projets. La liste évolue au rythme de mes apprentissages.",
  groups: [
    {
      id: 'langages',
      icon: 'code',
      title: 'Langages de programmation',
      description: 'Les langages utilisés au quotidien, du front-end aux scripts back-end.',
      items: [
        { id: 'html', name: 'HTML', note: '' },
        { id: 'css', name: 'CSS', note: '' },
        { id: 'javascript', name: 'JavaScript', note: '' },
        { id: 'typescript', name: 'TypeScript', note: '' },
        { id: 'sql', name: 'SQL', note: '' },
      ],
    },
    {
      id: 'frameworks',
      icon: 'layers',
      title: 'Frameworks & bibliothèques',
      description: 'Les outils qui structurent mes interfaces, mes API et mes accès aux données.',
      items: [
        { id: 'react', name: 'React', note: '' },
        { id: 'nextjs', name: 'Next.js', note: '' },
        { id: 'vite', name: 'Vite', note: '' },
        { id: 'tailwind', name: 'Tailwind CSS', note: '' },
        { id: 'nodejs', name: 'Node.js', note: '' },
        { id: 'express', name: 'Express', note: '' },
        { id: 'fastify', name: 'Fastify', note: '' },
        { id: 'nestjs', name: 'NestJS', note: '' },
        { id: 'prisma', name: 'Prisma', note: '' },
        { id: 'drizzle', name: 'Drizzle ORM', note: '' },
        { id: 'zod', name: 'Zod', note: '' },
        { id: 'betterauth', name: 'Better Auth', note: '' },
      ],
    },
    {
      id: 'donnees',
      icon: 'database',
      title: 'Bases de données & déploiement',
      description: 'Le stockage, la conteneurisation et la mise en ligne des projets.',
      items: [
        { id: 'postgresql', name: 'PostgreSQL', note: '' },
        { id: 'sqlite', name: 'SQLite', note: '' },
        { id: 'docker', name: 'Docker', note: '' },
        { id: 'vercel', name: 'Vercel', note: '' },
      ],
    },
    {
      id: 'outils',
      icon: 'wrench',
      title: 'Outils de développement',
      description: 'Mon environnement de travail, du premier commit au suivi des tests.',
      items: [
        { id: 'git', name: 'Git', note: '' },
        { id: 'github', name: 'GitHub', note: '' },
        { id: 'vscode', name: 'VS Code', note: '' },
        { id: 'bruno', name: 'Bruno', note: '' },
        { id: 'figma', name: 'Figma', note: '' },
        { id: 'npm', name: 'npm', note: '' },
        { id: 'pnpm', name: 'pnpm', note: '' },
        { id: 'bun', name: 'Bun', note: '' },
      ],
    },
  ],
}

const defaultTimeline: Timeline = {
  kicker: 'Parcours',
  title: 'Les étapes de mon *évolution.*',
  subtitle: 'Quelques repères dans mon parcours de développeur, construits projet après projet.',
  items: [
    {
      id: 'etape-1',
      period: '2024 — 2025',
      title: 'Premiers projets web publiés',
      organization: 'Projets personnels',
      description:
        "Conception d'applications avec React, TypeScript et Vite : Todo-App, Bookit-App, échangeur de devises et convertisseur, mises en ligne sur Vercel.",
      tag: 'Front-end',
    },
    {
      id: 'etape-2',
      period: '2026',
      title: 'API REST & back-end',
      organization: 'Projets personnels',
      description:
        "Développement d'API avec NestJS, Prisma et PostgreSQL (Tasks-Api, Expense-Api), puis d'une API de gestion lexicale (Agni-Lexicon).",
      tag: 'Back-end',
    },
    {
      id: 'etape-3',
      period: '2026',
      title: 'Applications complètes',
      organization: 'Projets personnels',
      description:
        "Conception d'applications full-stack : Folow (gestion financière), Mailo (assistant e-mail et veille) et ce portfolio administrable.",
      tag: 'Full-stack',
    },
  ],
}

const defaultSocials: Socials = {
  items: [
    { id: 'github', label: 'GitHub', url: 'https://github.com/SHOGUN26', icon: 'github' },
    { id: 'email', label: 'E-mail', url: 'mailto:xavierassemien49@gmail.com', icon: 'mail' },
  ],
}

export const DEFAULT_CONTENT: SiteContent = {
  profile: defaultProfile,
  skills: defaultSkills,
  timeline: defaultTimeline,
  socials: defaultSocials,
}

/**
 * Projets initiaux : uniquement des réalisations réelles du portfolio
 * (dépôts GitHub publics et projets locaux). Aucun lien de démo n'est inventé.
 */
export const DEFAULT_PROJECTS: ProjectInput[] = [
  {
    title: 'Folow',
    slug: 'folow',
    category: 'Application web',
    shortDescription:
      'Application de gestion financière personnelle pour suivre revenus, dépenses et budgets dans un tableau de bord clair.',
    description:
      "Folow est une application web de finances personnelles. Elle centralise les transactions, visualise la répartition des dépenses, suit les budgets et présente les flux financiers dans un tableau de bord unique. Le projet comprend une page de présentation, un espace d'authentification et un tableau de bord complet (aperçu, revenus, dépenses, transactions).",
    context:
      "Les outils de suivi budgétaire sont souvent soit trop complexes, soit limités à un tableur. Folow part d'un besoin simple : rendre les finances personnelles lisibles en un coup d'œil, avec une interface sobre et des indicateurs immédiatement compréhensibles.",
    features: [
      "Tableau de bord avec vue d'ensemble des soldes",
      'Suivi des revenus et des dépenses par catégorie',
      "Graphiques de répartition et d'évolution des flux",
      'Gestion des transactions et des budgets',
      "Parcours d'inscription et de connexion (Better Auth)",
      'Interface responsive construite avec Tailwind CSS',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Better Auth'],
    coverImage: '/images/projects/folow.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: 'https://github.com/SHOGUN26/Folow',
    status: 'en-developpement',
    projectDate: '2026-11',
    featured: true,
    sortOrder: 1,
  },
  {
    title: 'Mailo',
    slug: 'mailo',
    category: 'Application & IA',
    shortDescription:
      'Assistant personnel qui rassemble Gmail, veille technologique et échanges en langage naturel, sur Telegram et sur le web.',
    description:
      "Mailo est un assistant personnel conçu pour reprendre le contrôle de sa boîte mail. Il relie Gmail à un agent conversationnel accessible depuis Telegram et depuis une interface web : consultation des messages, veille technologique et dialogue en langage naturel. Le projet repose sur un backend Node.js/Fastify, une base SQLite en développement et un module de sécurité dédié.",
    context:
      "Entre les e-mails, les flux RSS et les notifications, l'information utile se noie vite. Mailo centralise ces sources et les rend interrogeables simplement, avec un accent particulier sur la sécurité : aucune clé n'est exposée et chaque action de l'agent est encadrée.",
    features: [
      'Connexion au compte Gmail via les API Google',
      'Bot Telegram avec commandes dédiées',
      'Veille technologique à partir de flux RSS',
      "Dialogue en langage naturel avec l'agent",
      'Backend Fastify sécurisé (permissions, validation Zod, crypto)',
      "Interface web React pour consulter et piloter l'assistant",
    ],
    technologies: ['Node.js', 'TypeScript', 'Fastify', 'SQLite', 'Drizzle ORM', 'grammY', 'Google APIs', 'Zod'],
    coverImage: '/images/projects/mailo.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: '',
    status: 'en-developpement',
    projectDate: '2026-12',
    featured: true,
    sortOrder: 2,
  },
  {
    title: 'Expense-Api',
    slug: 'expense-api',
    category: 'API & Back-end',
    shortDescription:
      'API REST de gestion de dépenses : chaque utilisateur gère ses propres dépenses et obtient un résumé par catégorie.',
    description:
      "Expense-Api est une API REST complète autour de la gestion de dépenses. Chaque utilisateur authentifié crée, consulte, modifie et supprime uniquement ses propres dépenses, avec un résumé agrégé par catégorie. Le projet sert aussi de socle technique réutilisable : authentification, validation, documentation et tests sont intégrés dès le départ.",
    context:
      "L'objectif était de construire une API robuste et prête pour la production : isolation stricte des données entre utilisateurs, validation systématique des entrées et documentation exploitable par un front-end, le tout dans une architecture modulaire NestJS.",
    features: [
      'Authentification des utilisateurs avec Better Auth',
      'CRUD complet des dépenses, limité au propriétaire',
      'Résumé des dépenses par catégorie',
      'Validation des requêtes avec Zod',
      'Documentation interactive avec Swagger',
      'Tests unitaires et de bout en bout (Vitest + Supertest)',
      "Environnement Docker pour PostgreSQL et l'API",
    ],
    technologies: ['NestJS', 'TypeScript', 'PostgreSQL', 'Prisma', 'Better Auth', 'Zod', 'Swagger', 'Vitest', 'Docker'],
    coverImage: '/images/projects/expense-api.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: 'https://github.com/SHOGUN26/Expense-Api',
    status: 'termine',
    projectDate: '2026-11',
    featured: true,
    sortOrder: 3,
  },
  {
    title: 'Quange Coiffure',
    slug: 'quange-coiffure',
    category: 'Site vitrine',
    shortDescription:
      'Site vitrine pour un salon de coiffure à Abidjan : services, horaires, équipe et itinéraire, avec un design éditorial.',
    description:
      "Quange Coiffure est un site vitrine conçu pour un salon de coiffure situé à Marcory Anoumabo, Abidjan. Tresses et nattes, coupe et coiffage, shampoing et soins y sont présentés à travers un design éditorial, des sections claires et un appel à la prise de rendez-vous.",
    context:
      "Le salon avait besoin d'une présence en ligne élégante et rapide, sans dépendre d'un système de gestion de contenu lourd. Le site met en avant les prestations et rassure les clientes grâce à une présentation soignée et des visuels optimisés.",
    features: [
      'Design éditorial avec typographies Bodoni Moda et Hanken Grotesk',
      'Polices auto-hébergées et images optimisées en WebP',
      'Sections services, horaires, équipe et contact',
      'Navigation par ancres et adaptation mobile',
      "Lien d'itinéraire vers Google Maps",
    ],
    technologies: ['HTML', 'CSS', 'JavaScript'],
    coverImage: '/images/projects/quange-coiffure.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: '',
    status: 'termine',
    projectDate: '2026-12',
    featured: true,
    sortOrder: 4,
  },
  {
    title: 'Bookit-App',
    slug: 'bookit-app',
    category: 'Application web',
    shortDescription: 'Application web de réservation de salles : catalogue, informations pratiques et gestion des réservations.',
    description:
      "Bookit-App est une application web permettant de réserver des salles. Construite avec Next.js (App Router), elle s'appuie sur Prisma pour la base de données, Kinde pour l'authentification et EdgeStore pour le stockage des images. Une API interne validée par Zod expose les salles et les réservations.",
    context:
      "Réserver une salle ne devrait pas demander un échange de dizaines d'e-mails. Bookit-App centralise le catalogue des salles, leurs informations et le processus de réservation dans une interface unique, avec une authentification intégrée.",
    features: [
      'Catalogue de salles avec images et descriptions',
      'Authentification des utilisateurs avec Kinde',
      'Réservation et suivi des réservations',
      'API interne Next.js validée avec Zod',
      "Stockage d'images avec EdgeStore",
      'Base de données PostgreSQL modélisée avec Prisma',
    ],
    technologies: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Tailwind CSS', 'Kinde Auth', 'EdgeStore', 'Zod'],
    coverImage: '/images/projects/bookit-app.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: 'https://github.com/SHOGUN26/Bookit-App',
    status: 'termine',
    projectDate: '2025-11',
    featured: false,
    sortOrder: 5,
  },
  {
    title: 'Tasks-Api',
    slug: 'tasks-api',
    category: 'API & Back-end',
    shortDescription:
      'API REST de gestion de tâches : authentification, opérations CRUD et documentation, sur un socle NestJS propre et testé.',
    description:
      "Tasks-Api est une API REST de gestion de tâches construite avec NestJS. Elle fournit une authentification par Better Auth, des points d'entrée CRUD protégés par utilisateur, une validation stricte des données et une documentation Swagger générée automatiquement.",
    context:
      "Ce projet a été l'occasion de consolider une architecture back-end réutilisable : modules clairs, guards d'authentification, gestion d'erreurs cohérente et tests automatisés, avant de l'utiliser comme base pour d'autres API.",
    features: [
      'Authentification et sessions avec Better Auth',
      'Création, lecture, mise à jour et suppression de tâches',
      "Chaque utilisateur n'accède qu'à ses propres données",
      'Validation des entrées avec Zod',
      'Documentation Swagger',
      'Tests unitaires et de bout en bout (Vitest, Supertest)',
    ],
    technologies: ['NestJS', 'TypeScript', 'PostgreSQL', 'Prisma', 'Better Auth', 'Zod', 'Swagger', 'Vitest'],
    coverImage: '/images/projects/tasks-api.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: 'https://github.com/SHOGUN26/Tasks-Api',
    status: 'termine',
    projectDate: '2026-10',
    featured: false,
    sortOrder: 6,
  },
  {
    title: 'Todo-App',
    slug: 'todo-app',
    category: 'Application web',
    shortDescription: 'Application de gestion de tâches réactive et épurée, pensée pour le quotidien.',
    description:
      "Todo-App est une application de liste de tâches construite avec React, TypeScript et Vite. L'interface, stylée avec Tailwind CSS et DaisyUI, permet de gérer ses tâches au quotidien. Le projet est déployé sur Vercel.",
    context:
      "Un projet court pour soigner l'expérience utilisateur : état local simple, retours visuels immédiats et interface accessible, sans surcharge fonctionnelle inutile.",
    features: [
      'Gestion des tâches au quotidien',
      'Interface réactive et accessible',
      'Thème soigné avec Tailwind CSS et DaisyUI',
      'Déploiement continu sur Vercel',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'DaisyUI'],
    coverImage: '/images/projects/todo-app.svg',
    gallery: [],
    demoUrl: 'https://todo-app-eight-lovat-21.vercel.app',
    githubUrl: 'https://github.com/SHOGUN26/Todo-App',
    status: 'termine',
    projectDate: '2025-11',
    featured: false,
    sortOrder: 7,
  },
  {
    title: 'Échangeur de devises',
    slug: 'echangeur-de-devises',
    category: 'Application web',
    shortDescription:
      'Application web de conversion de devises : choisissez une devise source et une devise cible pour obtenir le montant converti.',
    description:
      "Échangeur de devises est une application React conçue avec Vite. Elle permet de convertir un montant d'une devise à une autre via une interface directe, pensée pour aller à l'essentiel.",
    context:
      "Un exercice de style autour de la consommation d'API et de la gestion d'état dans React : peu d'écrans, mais un parcours sans friction.",
    features: [
      'Sélection des devises de départ et d’arrivée',
      "Conversion instantanée d'un montant",
      'Interface minimaliste et responsive',
      'Déploiement sur Vercel',
    ],
    technologies: ['React', 'Vite', 'JavaScript', 'CSS'],
    coverImage: '/images/projects/echangeur-devises.svg',
    gallery: [],
    demoUrl: 'https://echangeur-devise.vercel.app',
    githubUrl: 'https://github.com/SHOGUN26/echangeur-devise',
    status: 'termine',
    projectDate: '2025-04',
    featured: false,
    sortOrder: 8,
  },
  {
    title: 'Convertisseur',
    slug: 'convertisseur',
    category: 'Outil web',
    shortDescription: 'Outil de conversion en ligne construit avec React et Vite : une saisie simple et un résultat immédiat.',
    description:
      "Convertisseur est une application React/Vite qui transforme une valeur en temps réel. Le projet met l'accent sur la simplicité : un formulaire court, un résultat lisible et aucun rechargement de page.",
    context:
      "Un projet d'entraînement pour consolider les bases de React : composants, état et déploiement continu.",
    features: [
      'Saisie simple et résultat immédiat',
      'Interface minimaliste',
      'Application React sans rechargement',
      'Déploiement sur Vercel',
    ],
    technologies: ['React', 'Vite', 'JavaScript', 'CSS'],
    coverImage: '/images/projects/convertisseur.svg',
    gallery: [],
    demoUrl: 'https://convertor-xi.vercel.app',
    githubUrl: 'https://github.com/SHOGUN26/convertor',
    status: 'termine',
    projectDate: '2025-04',
    featured: false,
    sortOrder: 9,
  },
  {
    title: 'Agni-Lexicon',
    slug: 'agni-lexicon',
    category: 'API & Back-end',
    shortDescription:
      'API de gestion lexicale pour documenter une langue : entrées, sens, exemples, sources et notes de recherche.',
    description:
      "Agni-Lexicon est une API back-end dédiée à la description lexicale d'une langue : entrées lexicales, sens, catégories grammaticales, exemples, variétés, sources et notes de recherche, avec un système de relations entre entrées. Le modèle relationnel est exposé via des modules NestJS.",
    context:
      "Documenter une langue demande de relier de nombreuses informations : un sens peut avoir plusieurs exemples, chacun rattaché à une source et à une variété. Agni-Lexicon structure ces relations pour permettre un travail lexicographique rigoureux et évolutif.",
    features: [
      'Gestion des entrées lexicales et de leurs sens',
      "Catégories grammaticales, variétés et composants d'expressions",
      'Exemples et relations lexicales typées',
      'Sources et notes de recherche associées',
      'Authentification, validation Zod et documentation Swagger',
      'Base PostgreSQL modélisée avec Prisma',
    ],
    technologies: ['NestJS', 'TypeScript', 'PostgreSQL', 'Prisma', 'Better Auth', 'Zod', 'Swagger', 'Vitest'],
    coverImage: '/images/projects/agni-lexicon.svg',
    gallery: [],
    demoUrl: '',
    githubUrl: '',
    status: 'en-developpement',
    projectDate: '2026-12',
    featured: false,
    sortOrder: 10,
  },
]
