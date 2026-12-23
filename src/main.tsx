import React, { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { ArrowRight, CodeXml, ExternalLink, Github, X, Check, Mail, House } from 'lucide-react'
import './styles.css'

function DeveloperIllustration() {
  return <svg className="developer-art" viewBox="0 0 540 520" role="img" aria-label="Illustration d’un développeur travaillant sur son ordinateur">
    <circle cx="270" cy="265" r="191" fill="#8fb4ed" stroke="#171717" strokeWidth="3" />
    <path d="M97 160c-18-17-20-35-8-54l13 18 8-27 17 17-7 25" fill="#c8b5e9" stroke="#171717" strokeWidth="5" strokeLinejoin="round" />
    <path d="M113 160q-5 20 12 34" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
    <circle cx="451" cy="133" r="22" fill="#f4d56d" stroke="#171717" strokeWidth="5" />
    <path d="M442 158q28 27 20 55" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
    <circle cx="75" cy="369" r="29" fill="#f49a76" stroke="#171717" strokeWidth="5" />
    <path d="M220 178c-1-43 23-77 66-77 47 0 72 35 72 77v27H220z" fill="#151515" />
    <path d="M235 172c0-37 21-60 52-60s53 23 53 60v28c0 31-22 54-53 54s-52-23-52-54z" fill="#f49a76" stroke="#171717" strokeWidth="5" />
    <path d="M232 173q1-59 56-61c32 0 49 18 56 45-19 1-31-8-40-20-17 17-42 24-72 20z" fill="#151515" />
    <circle cx="263" cy="184" r="3.5" fill="#171717" /><circle cx="309" cy="184" r="3.5" fill="#171717" />
    <path d="M256 211q25 21 51 0" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
    <path d="M187 333q14-77 81-77 73 0 87 77" fill="#f4d56d" stroke="#171717" strokeWidth="5" />
    <path d="M219 270q49 49 96 0" fill="#f4d56d" stroke="#171717" strokeWidth="5" />
    <path d="M139 319h265l-26 129H164z" fill="#f7f4ed" stroke="#171717" strokeWidth="6" />
    <circle cx="271" cy="361" r="27" fill="#8fb4ed" stroke="#171717" strokeWidth="5" />
    <path d="M271 347v28m-14-14h28" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
    <path d="M127 452h288v18H127z" fill="#171717" /><path d="M182 470v32m198-32v32" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
    <path d="M420 94l5 15 16 1-13 9 4 16-12-10-13 10 5-16-13-9 16-1z" fill="#c8b5e9" stroke="#171717" strokeWidth="4" />
  </svg>
}

function AboutIllustration() {
  return <svg className="about-art" viewBox="0 0 300 300" role="img" aria-label="Petit personnage souriant entouré d’un anneau corail">
    <circle cx="150" cy="150" r="113" fill="#f08b69" stroke="#171717" strokeWidth="3" />
    <circle cx="150" cy="150" r="73" fill="#f7f4ed" stroke="#171717" strokeWidth="4" />
    <circle cx="126" cy="150" r="3" fill="#171717" /><circle cx="174" cy="150" r="3" fill="#171717" />
    <path d="M133 169q17 12 34 0" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
    <path d="M258 37l5 13 14 1-11 8 4 13-12-8-11 8 4-13-11-8 14-1z" fill="#171717" />
    <path d="M36 242l4 11 12 1-9 7 3 12-10-7-10 7 4-12-10-7 12-1z" fill="#171717" />
  </svg>
}

function App() {
  const [showAllProjects, setShowAllProjects] = useState(() => window.location.hash === '#projets')
  const [showContact, setShowContact] = useState(() => window.location.hash === '#contact')
  const [selectedProject, setSelectedProject] = useState<number | null>(null)
  const [admin, setAdmin] = useState(() => window.location.pathname === '/admin')
  useEffect(() => {
    if (selectedProject === null) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedProject(null) }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = '' }
  }, [selectedProject])
  const defaultProjects = [
    { category: 'APPLICATION WEB', title: 'Projet à venir 01', description: 'Un espace réservé à votre prochaine application web.', objective: 'Ajoutez ici le contexte, le besoin utilisateur et l’objectif concret du projet.', features: ['Fonctionnalité principale', 'Parcours responsive', 'Interface accessible'], tech: ['React', 'TypeScript'], color: 'preview-coral' },
    { category: 'SITE INTERACTIF', title: 'Projet à venir 02', description: 'Une future expérience digitale utile et bien pensée.', objective: 'Présentez le défi de conception et la manière dont cette expérience y répond.', features: ['Navigation interactive', 'Contenu adaptatif', 'Expérience accessible'], tech: ['HTML', 'CSS', 'JavaScript'], color: 'preview-lilac' },
    { category: 'PROJET PERSONNEL', title: 'Projet à venir 03', description: 'La place idéale pour raconter un projet personnel.', objective: 'Racontez l’idée à l’origine de ce projet et ce que vous avez construit.', features: ['Concept original', 'Interface soignée', 'Développement itératif'], tech: ['React', 'Git'], color: 'preview-yellow' },
  ]
  const [projectDetails] = useState(() => { try { return JSON.parse(localStorage.getItem('afrodev-projects') || 'null') || defaultProjects } catch { return defaultProjects } })
  const project = selectedProject === null ? null : projectDetails[selectedProject]
  return <main className="page-shell">
    <header className="topbar">
      <a className="brand" href="#accueil" aria-label="Accueil"><CodeXml aria-hidden="true" /><span>AFRO DEV</span></a>
      <nav aria-label="Navigation principale">
        <a className={`nav-link ${!showAllProjects && !showContact ? 'active' : ''}`} href="#accueil" onClick={() => {setShowAllProjects(false);setShowContact(false)}}>Accueil</a>
        <a className={`nav-link ${showAllProjects ? 'active' : ''}`} href="#projets" onClick={() => {setShowAllProjects(true);setShowContact(false)}}>Projets</a>
        <a className={`nav-link ${showContact ? 'active' : ''}`} href="#contact" onClick={() => {setShowContact(true);setShowAllProjects(false)}}>Contact</a>
      </nav>
      <a className="availability" href="#contact"><span className="status-dot" />Disponible</a>
    </header>

    {admin ? <AdminPanel onExit={() => { history.pushState({}, '', '/'); setAdmin(false) }} /> : showContact ? <section className="contact-page">
      <a className="back-home" href="#accueil" onClick={()=>setShowContact(false)}><House size={16}/> Retour à l’accueil</a>
      <div className="contact-page-heading"><p className="section-kicker">FAISONS CONNAISSANCE</p><h1>Parlons de ton <em>projet !</em></h1><p>Une idée, une question, une opportunité ? Écris-moi, je serai ravi d’échanger avec toi.</p></div>
      <div className="contact-layout"><form className="contact-form" onSubmit={event=>event.preventDefault()}><div className="form-row"><label>Ton nom<input placeholder="Jean Dupont" /></label><label>Ton e-mail<input type="email" placeholder="jean@email.fr" /></label></div><label>Sujet<input placeholder="J’ai une idée de projet..." /></label><label>Ton message<textarea placeholder="Raconte-moi tout !" /></label><button className="button button-coral" type="submit">Envoyer le message <ArrowRight size={17}/></button><small>Démonstration uniquement — aucun message n’est envoyé.</small></form>
        <aside className="contact-aside"><section className="social-card"><p className="section-kicker">RETROUVE-MOI ICI</p><h2>Restons connectés</h2><a className="social-link" href="https://github.com/SHOGUN26" target="_blank" rel="noreferrer"><span className="social-icon social-github"><Github size={23} strokeWidth={2.5}/></span><span><b>GitHub</b><small>github.com/SHOGUN26</small></span><ExternalLink size={18}/></a><a className="social-link" href="https://www.tiktok.com/" target="_blank" rel="noreferrer"><span className="social-icon social-tiktok"><strong>♪</strong></span><span><b>TikTok</b><small>Lien à personnaliser</small></span><ExternalLink size={18}/></a><a className="social-link" href="mailto:contact@afrodev.fr"><span className="social-icon social-email"><Mail size={22}/></span><span><b>E-mail</b><small>contact@afrodev.fr</small></span><ExternalLink size={18}/></a></section><div className="contact-art"><span>À bientôt !</span><DeveloperIllustration/></div></aside>
      </div>
    </section> : showAllProjects ? <section className="all-projects-page" id="projets">
      <a className="back-home" href="#accueil" onClick={() => setShowAllProjects(false)}>⌂ &nbsp;Retour à l’accueil</a>
      <div className="all-projects-intro"><p className="section-kicker">MON TERRAIN DE JEU</p><h1>Mes <em>projets</em></h1><p>Découvrez quelques projets sur lesquels j’ai travaillé — ou plutôt, les<br className="desktop-break"/> emplacements prêts à accueillir vos vraies réalisations.</p></div>
      <div className="all-projects-grid">
        {[0,1,2,3].map((i) => { const d=projectDetails[i%3]; const title=`Projet à venir 0${i+1}`; const desc=[d.description,'Une future expérience digitale utile et bien pensée.','La place idéale pour raconter un projet personnel.','Une expérimentation destinée à montrer votre progression.'][i]; const tech=[['React','TypeScript'],['HTML','CSS','JavaScript'],['React','Git'],['TypeScript','CSS']][i]; return <article key={i} className="project-card" role="button" tabIndex={0} onClick={()=>setSelectedProject(i%3)}><div className={`project-preview ${['preview-coral','preview-lilac','preview-yellow','preview-green'][i]}`}><span className="project-category">{d.category}</span><span className="project-sparkle">✦</span><div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div><span className="code-mark">&lt;/&gt;</span></div><div className="project-info"><span className="temporary-label">CONTENU TEMPORAIRE</span><h3>{title}</h3><p>{desc}</p><div className="tech-tags">{tech.map(t=><span key={t}>{t}</span>)}</div><span className="discover-link">Découvrir <ArrowRight size={17}/></span></div></article> })}
      </div>
    </section> : <>
    <section className="hero" id="accueil">
      <span className="tape" aria-hidden="true" />
      <div className="hero-copy">
        <div className="hello"><span aria-hidden="true">✦</span> HELLO, JE SUIS</div>
        <p className="name">AFRO DEV</p>
        <h1>Développeur<br /><em>Web</em></h1>
        <p className="intro">Je conçois des expériences web <strong>créatives</strong>, fonctionnelles et agréables à utiliser.</p>
        <div className="actions">
          <a className="button button-coral" href="#projets">Découvrir mes projets <ArrowRight size={17} /></a>
          <a className="button button-lilac" href="#contact">Me contacter <ArrowRight size={17} /></a>
        </div>
      </div>
      <div className="illustration-wrap"><DeveloperIllustration /></div>
      <p className="side-note">CRÉER. APPRENDRE. PARTAGER.</p>
    </section>
    <section className="about-section" id="apropos">
      <div className="about-illustration"><AboutIllustration /></div>
      <div className="about-copy">
        <p className="section-kicker">01 — QUI SUIS-JE ?</p>
        <h2>À propos de moi</h2>
        <p>Je suis un jeune développeur passionné par la création d’applications web. J’aime transformer des idées en expériences numériques <strong>fonctionnelles, intuitives et agréables</strong> à utiliser.</p>
        <p>Je cherche constamment à apprendre, expérimenter et améliorer mes compétences — un projet à la fois.</p>
      </div>
      <div className="about-aside"><span>TOUJOURS CURIEUX</span><ArrowRight size={25} strokeWidth={2.5} /></div>
    </section>
    <section className="skills-section" aria-labelledby="skills-title">
      <div className="skills-heading">
        <p className="section-kicker">02 — MA BOÎTE À OUTILS</p>
        <h2 id="skills-title">Ce que j’utilise</h2>
        <p>Des bases solides, beaucoup de curiosité et l’envie de progresser<br className="desktop-break" /> chaque jour.</p>
      </div>
      <div className="skill-grid">
        <article className="skill-card skill-coral"><span className="skill-icon">&lt;H&gt;</span><h3>HTML</h3><p>SOLIDE</p></article>
        <article className="skill-card skill-blue"><span className="skill-icon">#</span><h3>CSS</h3><p>SOLIDE</p></article>
        <article className="skill-card skill-yellow"><span className="skill-icon skill-js">JS</span><h3>JavaScript</h3><p>SOLIDE</p></article>
        <article className="skill-card skill-lilac"><span className="skill-icon skill-react">✿</span><h3>React</h3><p>EN PROGRESSION</p></article>
        <article className="skill-card skill-green"><span className="skill-icon skill-ts">TS</span><h3>TypeScript</h3><p>EN PROGRESSION</p></article>
        <article className="skill-card skill-paper"><span className="skill-icon skill-git">⌘</span><h3>Git / GitHub</h3><p>EN PROGRESSION</p></article>
      </div>
      <p className="skills-note">Je développe mes compétences backend progressivement, sans prétendre maîtriser ce que j’apprends encore.</p>
    </section>
    <section className="projects-section" id="projets">
      <div className="projects-heading">
        <div><p className="section-kicker">03 — SÉLECTION</p><h2>Projets à la une</h2></div>
        <a className="all-projects button" href="#projets" onClick={() => { setShowAllProjects(true); window.scrollTo({top:0,behavior:'smooth'}) }}>Voir tous les projets <ArrowRight size={17} /></a>
      </div>
      <div className="project-grid">
        <article className="project-card" role="button" tabIndex={0} onClick={() => setSelectedProject(0)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedProject(0) } }} aria-label="Ouvrir Projet à venir 01">
          <div className="project-preview preview-coral"><span className="project-category">APPLICATION WEB</span><span className="project-sparkle">✦</span><div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div><span className="code-mark">&lt;/&gt;</span></div>
          <div className="project-info"><span className="temporary-label">CONTENU TEMPORAIRE</span><h3>Projet à venir 01</h3><p>Un espace réservé à votre prochaine application web.</p><div className="tech-tags"><span>React</span><span>TypeScript</span></div><span className="discover-link">Découvrir <ArrowRight size={17}/></span></div>
        </article>
        <article className="project-card" role="button" tabIndex={0} onClick={() => setSelectedProject(1)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedProject(1) } }} aria-label="Ouvrir Projet à venir 02">
          <div className="project-preview preview-lilac"><span className="project-category">SITE INTERACTIF</span><span className="project-sparkle">✦</span><div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div><span className="code-mark">&lt;/&gt;</span></div>
          <div className="project-info"><span className="temporary-label">CONTENU TEMPORAIRE</span><h3>Projet à venir 02</h3><p>Une future expérience digitale utile et bien pensée.</p><div className="tech-tags"><span>HTML</span><span>CSS</span><span>JavaScript</span></div><span className="discover-link">Découvrir <ArrowRight size={17}/></span></div>
        </article>
        <article className="project-card" role="button" tabIndex={0} onClick={() => setSelectedProject(2)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedProject(2) } }} aria-label="Ouvrir Projet à venir 03">
          <div className="project-preview preview-yellow"><span className="project-category">PROJET PERSONNEL</span><span className="project-sparkle">✦</span><div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div><span className="code-mark">&lt;/&gt;</span></div>
          <div className="project-info"><span className="temporary-label">CONTENU TEMPORAIRE</span><h3>Projet à venir 03</h3><p>La place idéale pour raconter un projet personnel.</p><div className="tech-tags"><span>React</span><span>Git</span></div><span className="discover-link">Découvrir <ArrowRight size={17}/></span></div>
        </article>
      </div>
    </section>
    {project && <div className="project-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedProject(null) }}>
      <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-project-title">
        <div className={`modal-preview project-preview ${project.color}`}><span className="project-category">{project.category}</span><button className="modal-close" onClick={() => setSelectedProject(null)} aria-label="Fermer la fiche projet"><X size={21}/></button><div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div><span className="code-mark">&lt;/&gt;</span></div>
        <div className="modal-body"><span className="temporary-label">CONTENU TEMPORAIRE À PERSONNALISER</span><h2 id="modal-project-title">{project.title}</h2><p className="modal-description">{project.description}</p>
          <div className="modal-details"><div><h3>Problématique &amp; objectif</h3><p>{project.objective}</p></div><div><h3>Fonctionnalités</h3><ul>{project.features.map((feature:string) => <li key={feature}><Check size={15}/>{feature}</li>)}</ul></div></div>
          <div className="modal-tech"><h3>Technologies utilisées</h3><div className="tech-tags">{project.tech.map((tech:string) => <span key={tech}>{tech}</span>)}</div></div>
          <div className="modal-links"><button disabled><Github size={18}/> GitHub — à ajouter</button><button disabled><ExternalLink size={18}/> Démo — à ajouter</button></div>
        </div>
      </section>
    </div>}
    <section className="contact-cta" aria-labelledby="contact-title">
      <span className="cta-corner" aria-hidden="true" />
      <div className="cta-copy"><p className="section-kicker">UNE IDÉE, UN CAFÉ ?</p><h2 id="contact-title">Un projet en tête ?<br /><em>Discutons-en !</em></h2></div>
      <div className="cta-decoration" aria-hidden="true"><span>✦</span><ArrowRight size={48} strokeWidth={1.8} /></div>
      <a className="button button-coral cta-button" href="#contact">Me contacter <ArrowRight size={17} /></a>
    </section>
    </>}
    {showAllProjects && !admin && selectedProject !== null && project && <ProjectModal project={project} onClose={() => setSelectedProject(null)} />}
    <footer className="site-footer" id="contact">
      <a className="footer-signature" href="#accueil"><CodeXml aria-hidden="true" /> avec curiosité</a>
      <p>© 2026 AFRO DEV — Portfolio à personnaliser</p>
      <a className="back-to-top" href="#accueil">Retour en haut ↑</a>
      <a className="admin-entry" href="/admin" onClick={event=>{event.preventDefault();history.pushState({},'','/admin');setAdmin(true);setShowContact(false);setShowAllProjects(false)}}>Administration</a>
    </footer>
  </main>
}

function ProjectModal({project,onClose}:{project:{category:string;title:string;description:string;objective:string;features:string[];tech:string[];color:string;github?:string;demo?:string;image?:string},onClose:()=>void}){return <div className="project-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="project-modal" role="dialog" aria-modal="true"><div className={`modal-preview project-preview ${project.color}`}><span className="project-category">{project.category}</span><button className="modal-close" onClick={onClose} aria-label="Fermer"><X/></button>{project.image&&<img className="project-cover" src={project.image}/>}<div className="browser-mock"><div className="browser-bar"><i/><i/><i/></div><div className="mock-content"><div className="mock-copy"><b/><b/><span/></div><div className="mock-art"><i/></div></div></div></div><div className="modal-body"><span className="temporary-label">FICHE PROJET</span><h2>{project.title}</h2><p>{project.description}</p><div className="modal-details"><div><h3>Problématique &amp; objectif</h3><p>{project.objective}</p></div><div><h3>Fonctionnalités</h3>{project.features.map(f=><p key={f}>✓ &nbsp;{f}</p>)}</div></div><div className="modal-tech"><h3>Technologies utilisées</h3><div className="tech-tags">{project.tech.map(t=><span key={t}>{t}</span>)}</div></div><div className="modal-links">{project.github&&<a href={project.github} target="_blank" rel="noreferrer"><Github/> GitHub</a>}{project.demo&&<a href={project.demo} target="_blank" rel="noreferrer"><ExternalLink/> Démo</a>}</div></div></section></div>}

type ManagedProject={category:string;title:string;description:string;objective:string;features:string[];tech:string[];color:string;github:string;demo:string;image:string}
function AdminPanel({onExit}:{onExit:()=>void}){const initial:ManagedProject[]=[{category:'APPLICATION WEB',title:'Projet à venir 01',description:'Un espace réservé à votre prochaine application web.',objective:'Présentez l’objectif du projet.',features:['Fonctionnalité principale','Parcours responsive','Interface accessible'],tech:['React','TypeScript'],color:'preview-coral',github:'',demo:'',image:''},{category:'SITE INTERACTIF',title:'Projet à venir 02',description:'Une future expérience digitale utile et bien pensée.',objective:'Présentez le défi du projet.',features:['Navigation interactive','Contenu adaptatif'],tech:['HTML','CSS','JavaScript'],color:'preview-lilac',github:'',demo:'',image:''},{category:'PROJET PERSONNEL',title:'Projet à venir 03',description:'La place idéale pour raconter un projet personnel.',objective:'Racontez le projet.',features:['Concept original'],tech:['React','Git'],color:'preview-yellow',github:'',demo:'',image:''}];const [items,setItems]=useState<ManagedProject[]>(()=>{try{return JSON.parse(localStorage.getItem('afrodev-projects')||'null')||initial}catch{return initial}});const [adding,setAdding]=useState(false);const [draft,setDraft]=useState<ManagedProject>({category:'PROJET PERSONNEL',title:'',description:'',objective:'',features:[],tech:[],color:'preview-green',github:'',demo:'',image:''});const save=(next:ManagedProject[])=>{setItems(next);localStorage.setItem('afrodev-projects',JSON.stringify(next))};const edit=(i:number,key:keyof ManagedProject,value:ManagedProject[keyof ManagedProject])=>save(items.map((p,n)=>n===i?{...p,[key]:value}:p));const imageInput=(onImage:(value:string)=>void)=><label className="image-picker">＋ Choisir une image<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){const reader=new FileReader();reader.onload=()=>onImage(String(reader.result));reader.readAsDataURL(f)}}}/></label>;return <section className="admin-page"><button className="back-home" onClick={onExit}>← Voir le portfolio</button><h1>Gestion des projets</h1><p>Modifications enregistrées dans ce navigateur.</p><button className="button button-coral" onClick={()=>setAdding(true)}>+ Ajouter un projet</button>{items.map((p,i)=><article className="admin-project" key={i}><header><strong>{p.title||'Projet sans titre'}</strong><button onClick={()=>save(items.filter((_,n)=>n!==i))}>Supprimer</button></header><div className="admin-fields">{(['title','category','description','objective','github','demo'] as const).map(k=><label key={k}>{({title:'Titre',category:'Catégorie',description:'Description',objective:'Objectif',github:'Lien GitHub',demo:'Lien démo'})[k]}<input value={p[k]} onChange={e=>edit(i,k,e.target.value)}/></label>)}<label>Technologies (séparées par virgules)<input value={p.tech.join(', ')} onChange={e=>edit(i,'tech',e.target.value.split(',').map(x=>x.trim()).filter(Boolean))}/></label><label>Fonctionnalités (séparées par virgules)<input value={p.features.join(', ')} onChange={e=>edit(i,'features',e.target.value.split(',').map(x=>x.trim()).filter(Boolean))}/></label>{imageInput(value=>edit(i,'image',value))}{p.image&&<img className="admin-thumb" src={p.image}/>}</div></article>)}{adding&&<div className="project-modal-backdrop"><form className="admin-dialog" onSubmit={e=>{e.preventDefault();save([...items,draft]);setAdding(false);setDraft({...draft,title:'',description:'',image:''})}}><button type="button" className="modal-close" onClick={()=>setAdding(false)}><X/></button><h2>Ajouter un projet</h2><label>Titre<input required value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label>Catégorie<input value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}/></label><label>Description<textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>Objectif<textarea value={draft.objective} onChange={e=>setDraft({...draft,objective:e.target.value})}/></label><label>Technologies<input value={draft.tech.join(', ')} onChange={e=>setDraft({...draft,tech:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/></label><label>Lien GitHub<input value={draft.github} onChange={e=>setDraft({...draft,github:e.target.value})}/></label><label>Lien démo<input value={draft.demo} onChange={e=>setDraft({...draft,demo:e.target.value})}/></label>{imageInput(value=>setDraft({...draft,image:value}))}<button className="button button-coral" type="submit">Enregistrer le projet</button></form></div>}</section>}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
