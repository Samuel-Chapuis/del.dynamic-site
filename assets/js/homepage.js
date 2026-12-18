const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08 }
);

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

/* ==========================================================================
   Simulation Viewport Quick Controls
   ========================================================================== */
const simToggleBtn = document.getElementById('simToggleBtn');
const simResetBtn = document.getElementById('simResetBtn');

if (simToggleBtn) {
  simToggleBtn.addEventListener('click', () => {
    if (!window.flowSim) return;
    const running = window.flowSim.toggle();
    simToggleBtn.textContent = running ? 'pause' : 'play';
  });
}

if (simResetBtn) {
  simResetBtn.addEventListener('click', () => {
    if (!window.flowSim) return;
    window.flowSim.reset();
  });
}

/* ==========================================================================
   Copy Email Helper
   ========================================================================== */
const copyEmailButton = document.getElementById('copyEmailButton');
const copyToast = document.getElementById('copyToast');
let copyToastTimeout = null;

function showCopyToast() {
  if (!copyToast) return;
  copyToast.classList.add('is-visible');
  if (copyToastTimeout) clearTimeout(copyToastTimeout);
  copyToastTimeout = setTimeout(() => {
    copyToast.classList.remove('is-visible');
  }, 2000);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_error) {
      // Fall through to legacy copy path
    }
  }

  const tempInput = document.createElement('textarea');
  tempInput.value = text;
  tempInput.setAttribute('readonly', '');
  tempInput.style.position = 'absolute';
  tempInput.style.left = '-9999px';
  document.body.appendChild(tempInput);
  tempInput.select();

  const copied = document.execCommand('copy');
  document.body.removeChild(tempInput);
  return copied;
}

window.copyContactEmail = async function copyContactEmail() {
  const email =
    (copyEmailButton && copyEmailButton.getAttribute('data-copy-email')) ||
    'samuel.chapuis@del-dynamic.fr';
  const ok = await copyTextToClipboard(email);
  if (ok) showCopyToast();
  return ok;
};

if (copyEmailButton) {
  copyEmailButton.addEventListener('click', async (event) => {
    event.preventDefault();
    const ok = await window.copyContactEmail();
    if (!ok) {
      window.location.href = copyEmailButton.href;
    }
  });
}

/* ==========================================================================
   Bilingual i18n (EN / FR)
   ========================================================================== */
const langToggleButton = document.getElementById('langToggleButton');
const metaDescription = document.querySelector('meta[name="description"]');

const translations = {
  en: {
    'meta.description':
      'Simulation, embedded systems and technical software for high-performance engineering challenges.',
    'nav.services': 'services',
    'nav.experiences': 'experiences',
    'nav.material': 'lab',
    'nav.software': 'software',
    'nav.about': 'about',
    'nav.contact': 'contact',
    'hero.title': 'Engineering complex systems. From physics to code.',
    'hero.description':
      'Simulation, embedded systems and technical software for high-performance engineering challenges. Built for startups, R&D teams and industrial projects requiring rigorous execution.',
    'hero.cta.contact': 'get-in-touch',
    'hero.cta.services': './services --list',
    'hero.sim.hint': 'click field to inject pulse',
    'cli.placeholder': 'type a command (help, ls, cd lab, open cv, sim pause)...',
    'services.title': 'Services',
    'services.description':
      'Focused engineering support across simulation, embedded systems, technical software, data and AI.',
    'services.card1.title': 'Simulation & Thermal Engineering',
    'services.card1.description':
      'Physics-based analysis for systems under thermal, aerodynamic or multiphysical constraints.',
    'services.card1.item1': 'CFD studies',
    'services.card1.item2': 'Heat transfer analysis',
    'services.card1.item3': 'Performance optimization',
    'services.card2.title': 'Embedded, Control & Technical Software',
    'services.card2.description':
      'End-to-end technical development from control architecture to robust scientific tooling for engineering teams.',
    'services.card2.item1': 'Embedded development',
    'services.card2.item2': 'Control architecture',
    'services.card2.item3': 'Python & C++ engineering tools',
    'services.card3.title': 'Data Engineering & AI for R&D',
    'services.card3.description':
      'Data-driven methods to model complex phenomena, analyze experiments and accelerate technical decision-making.',
    'services.card3.item1': 'Multiscale data analysis',
    'services.card3.item2': 'Predictive modeling workflows',
    'services.card3.item3': 'Big Data & applied AI pipelines',
    'experiences.title': 'Selected experience',
    'experiences.description':
      'A background combining aerospace engineering, applied research and technical product development.',
    'experiences.card1.title': 'Thermal optimization under high power-density constraints',
    'experiences.card1.description':
      'Engineering work focused on thermal behavior, constrained performance and embedded systems for drone automation.',
    'experiences.card2.title': 'Wireless power transmitter prototype',
    'experiences.card2.description':
      'Multiphysical modeling, system optimization and software for control and data analysis in an R&D context.',
    'experiences.card3.title': 'Autonomous VTOL flying wing concept',
    'experiences.card3.description':
      'Design of an autonomous flying wing capable of carrying a secondary UAV for dedicated mission scenarios.',
    'material.title': 'Prototyping Lab',
    'material.description':
      'Core hardware available for fast iterations, electronics validation and physical prototyping.',
    'material.card1.title': '3D Printing',
    'material.card1.description':
      'Fast fabrication of functional parts for mechanical integration, enclosure tests and iterative design.',
    'material.card2.title': '2-Channel Lab Oscilloscope',
    'material.card2.description':
      'Measurement and debugging of analog and digital signals for embedded and power electronics work.',
    'material.card3.title': 'Adjustable Voltage Supply',
    'material.card3.description':
      'Stable DC power source for prototyping, characterization and controlled bench validation.',
    'software.title': 'Software',
    'software.description':
      'Core software stack used across CAD, multiphysical simulation, electronics and flight control.',
    'about.title': 'About',
    'about.description':
      'del·dynamic is built around a simple idea: high-level engineering should remain readable, rigorous and actionable.',
    'about.card.title': 'Background',
    'about.card.description':
      'Engineer specialized in simulation, embedded systems and technical software development, with experience in aerospace, applied research and complex system design.',
    'about.card.note':
      'The positioning is intentionally focused: physics-based reasoning, technical clarity and execution that can support real engineering teams.',
    'about.stat1.title': 'Simulation',
    'about.stat1.description': 'CFD, thermal analysis, multiphysical reasoning',
    'about.stat2.title': 'Systems',
    'about.stat2.description': 'Embedded development, automation, control logic',
    'about.stat3.title': 'Software',
    'about.stat3.description': 'Big data analysis, machine learning, applied mathematics',
    'contact.title': 'Let’s discuss your project.',
    'contact.description':
      'Whether you need support on simulation, control systems or technical software, the first step is a clear conversation around scope, constraints and expected outcomes.',
    'contact.button.mail': 'copy-email',
    'contact.button.linkedin': 'linkedin',
    'contact.copyToast': '[COPIED] samuel.chapuis@del-dynamic.fr',
    'contact.details.title': 'Contact details',
    'contact.details.item1': 'Paris, France',
    'contact.details.item2': 'Hybrid / remote collaboration',
    'contact.details.item3':
      'Projects for startups, R&D teams and industrial engineering needs'
  },
  fr: {
    'meta.description':
      'Simulation, systèmes embarqués et logiciels techniques pour des défis d’ingénierie haute performance.',
    'nav.services': 'services',
    'nav.experiences': 'expériences',
    'nav.material': 'labo',
    'nav.software': 'logiciels',
    'nav.about': 'à-propos',
    'nav.contact': 'contact',
    'hero.title': 'Ingénierie des systèmes complexes. De la physique au code.',
    'hero.description':
      'Simulation, systèmes embarqués et logiciels techniques pour des défis d’ingénierie haute performance. Conçu pour les startups, les équipes R&D et les projets industriels exigeants.',
    'hero.cta.contact': 'me-contacter',
    'hero.cta.services': './services --list',
    'hero.sim.hint': 'cliquer pour injecter une impulsion',
    'cli.placeholder': 'entrer une commande (help, ls, cd lab, open cv, sim pause)...',
    'services.title': 'Services',
    'services.description':
      'Support d’ingénierie ciblé en simulation, systèmes embarqués, logiciels techniques, data et IA.',
    'services.card1.title': 'Simulation & ingénierie thermique',
    'services.card1.description':
      'Analyses basées sur la physique pour des systèmes soumis à des contraintes thermiques, aérodynamiques ou multiphysiques.',
    'services.card1.item1': 'Études CFD',
    'services.card1.item2': 'Analyse de transfert thermique',
    'services.card1.item3': 'Optimisation des performances',
    'services.card2.title': 'Embarqué, contrôle & logiciel technique',
    'services.card2.description':
      'Développement technique de bout en bout, de l’architecture de contrôle aux outils scientifiques robustes pour les équipes d’ingénierie.',
    'services.card2.item1': 'Développement embarqué',
    'services.card2.item2': 'Architecture de contrôle',
    'services.card2.item3': 'Outils d’ingénierie Python & C++',
    'services.card3.title': 'Data engineering & IA pour la R&D',
    'services.card3.description':
      'Méthodes orientées données pour modéliser des phénomènes complexes, analyser des essais et accélérer les décisions techniques.',
    'services.card3.item1': 'Analyse de données multi-échelles',
    'services.card3.item2': 'Workflows de modélisation prédictive',
    'services.card3.item3': 'Pipelines Big Data & IA appliquée',
    'experiences.title': 'Expériences sélectionnées',
    'experiences.description':
      'Un parcours à la croisée de l’ingénierie aérospatiale, de la recherche appliquée et du développement produit technique.',
    'experiences.card1.title':
      'Optimisation thermique sous fortes contraintes de densité de puissance',
    'experiences.card1.description':
      'Travaux d’ingénierie axés sur le comportement thermique, la performance sous contraintes et les systèmes embarqués pour l’automatisation de drones.',
    'experiences.card2.title': 'Prototype de transmetteur d’énergie sans fil',
    'experiences.card2.description':
      'Modélisation multiphysique, optimisation système et logiciels de contrôle et d’analyse de données en contexte R&D.',
    'experiences.card3.title': 'Concept d’aile volante VTOL autonome',
    'experiences.card3.description':
      'Conception d’une aile volante autonome capable d’embarquer un drone secondaire pour des missions dédiées.',
    'material.title': 'Laboratoire de prototypage',
    'material.description':
      'Matériel disponible pour des itérations rapides, la validation électronique et le prototypage physique.',
    'material.card1.title': 'Impression 3D',
    'material.card1.description':
      'Fabrication rapide de pièces fonctionnelles pour l’intégration mécanique, les tests de boîtiers et la conception itérative.',
    'material.card2.title': 'Oscilloscope de laboratoire 2 voies',
    'material.card2.description':
      'Mesure et débogage de signaux analogiques et numériques pour l’embarqué et l’électronique de puissance.',
    'material.card3.title': 'Alimentation à tension réglable',
    'material.card3.description':
      'Source d’alimentation DC stable pour le prototypage, la caractérisation et la validation sur banc.',
    'software.title': 'Logiciels',
    'software.description':
      'Pile logicielle utilisée pour la conception CAO, la simulation multiphysique, l’électronique et le contrôle de vol.',
    'about.title': 'À propos',
    'about.description':
      'del·dynamic repose sur une idée simple : une ingénierie de haut niveau doit rester lisible, rigoureuse et actionnable.',
    'about.card.title': 'Parcours',
    'about.card.description':
      'Ingénieur spécialisé en simulation, systèmes embarqués et développement de logiciels techniques, avec une expérience en aérospatial, recherche appliquée et conception de systèmes complexes.',
    'about.card.note':
      'Le positionnement est volontairement ciblé : raisonnement physique, clarté technique et exécution au service d’équipes d’ingénierie réelles.',
    'about.stat1.title': 'Simulation',
    'about.stat1.description': 'CFD, analyse thermique, raisonnement multiphysique',
    'about.stat2.title': 'Systèmes',
    'about.stat2.description': 'Développement embarqué, automatisation, logique de contrôle',
    'about.stat3.title': 'Logiciel',
    'about.stat3.description': 'Analyse Big Data, machine learning, mathématiques appliquées',
    'contact.title': 'Discutons de votre projet.',
    'contact.description':
      'Que vous ayez besoin de support en simulation, systèmes de contrôle ou logiciels techniques, la première étape est un échange clair sur le périmètre, les contraintes et les résultats attendus.',
    'contact.button.mail': 'copier-email',
    'contact.button.linkedin': 'linkedin',
    'contact.copyToast': '[COPIÉ] samuel.chapuis@del-dynamic.fr',
    'contact.details.title': 'Coordonnées',
    'contact.details.item1': 'Paris, France',
    'contact.details.item2': 'Collaboration hybride / à distance',
    'contact.details.item3':
      'Projets pour startups, équipes R&D et besoins d’ingénierie industrielle'
  }
};

function applyLanguage(lang) {
  const activeLang = translations[lang] ? lang : 'en';
  const map = translations[activeLang];

  document.documentElement.lang = activeLang;
  if (metaDescription && map['meta.description']) {
    metaDescription.setAttribute('content', map['meta.description']);
  }

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    const value = map[key];
    if (typeof value === 'string') {
      node.textContent = value;
    }
  });

  const cliInput = document.getElementById('cliInput');
  if (cliInput && map['cli.placeholder']) {
    cliInput.setAttribute('placeholder', map['cli.placeholder']);
  }

  if (langToggleButton) {
    langToggleButton.textContent = `[${activeLang.toUpperCase()}]`;
    langToggleButton.setAttribute(
      'aria-label',
      activeLang === 'en' ? 'Switch to French' : 'Basculer en anglais'
    );
  }
}

window.setSiteLanguage = function setSiteLanguage(lang) {
  const normalized = lang === 'fr' ? 'fr' : 'en';
  localStorage.setItem('siteLanguage', normalized);
  applyLanguage(normalized);
};

if (langToggleButton) {
  const storedLang = localStorage.getItem('siteLanguage') || 'en';
  applyLanguage(storedLang);

  langToggleButton.addEventListener('click', () => {
    const currentLang = document.documentElement.lang === 'fr' ? 'fr' : 'en';
    const nextLang = currentLang === 'en' ? 'fr' : 'en';
    window.setSiteLanguage(nextLang);
  });
}
