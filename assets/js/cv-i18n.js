const cvTranslations = {
  fr: {
    "nav.home": "Accueil",
    "nav.pdf": "PDF (1 page)",
    "nav.print": "Imprimer",
    "profile.subtitle": "Ingénieur aérospatial & M.Sc. Mathématiques appliquées",
    "about.title": "À propos",
    "about.p1": "Diplômé d'un M.Sc. en mathématiques appliquées à CentraleSupélec et ingénieur aérospatial diplômé de l'ESTACA, je travaille à l'intersection du scientific machine learning, de la dynamique des fluides et des systèmes autonomes.",
    "about.p2": "De la modélisation générative de champs turbulents issus de DNS (CEA) à la validation automatisée sur drones physiques et simulateur (Parrot), j'aborde les problèmes physiques de bout en bout — de la formulation mathématique jusqu'au système opérationnel. Je m'intéresse particulièrement aux modèles génératifs pour les systèmes gouvernés par des EDP, à la turbulence, aux représentations multi-échelles et au contrôle de systèmes autonomes.",
    "interests.title": "Intérêts scientifiques & techniques",
    "interests.1": "Modélisation générative des systèmes physiques et dynamiques",
    "interests.2": "Modélisation et contrôle de systèmes dynamiques par apprentissage",
    "interests.3": "Modèles de diffusion et modèles basés sur les flux (flow-based)",
    "interests.4": "Robotique, autonomie des drones et IA embarquée",
    "interests.5": "Apprentissage automatique scientifique pour la dynamique des fluides",
    "interests.6": "Turbulence, écoulements multiphasiques et mécanique des fluides numérique",
    "experience.title": "Expérience",
    "experience.parrot.role": "Ingénieur test automatique (prestataire via del.dynamic) - Parrot",
    "experience.parrot.desc": "Développement et exécution de tests automatiques pour drones physiques et en simulation au sein de l'équipe de test automatique.",
    "experience.parrot.tags": "Python - Tests automatiques - Drones - Simulateur - HIL / SIL",
    "experience.deldynamic.bannerPrefix": "Fondateur de",
    "experience.deldynamic.bannerSuffix": "Activité indépendante de conseil et d'ingénierie (simulation, CFD, logiciel et systèmes embarqués).",
    "experience.cea.role": "Stagiaire recherche - CEA",
    "experience.cea.desc": "Scientific machine learning pour l'instabilité de Rayleigh-Taylor. Développement de modèles de diffusion score-based en PyTorch pour des champs physiques 2D issus de DNS, incluant représentations multi-échelles, workflows HPC et validation physiquement informée par statistiques et spectres.",
    "experience.cea.repoLabel": "Dépôt :",
    "experience.iris.role": "Stagiaire ingénieur recherche - Iris Lab",
    "experience.iris.desc": "Stabilisation de drones multirotors, contrôle de vol, instrumentation et transmission d'énergie laser. Travail avec ArduPilot, MAVLink, Mission Planner, MATLAB et Python, couvrant modélisation, intégration système, essais banc et préparation d'essais en vol.",
    "experience.iris.tags": "ArduPilot - MAVLink - MATLAB - Python - Contrôle de vol - Laser",
    "experience.ras.role": "Stagiaire analyse de données - La Réunion Aérienne et Spatiale",
    "experience.ras.tags": "Analyse de données - Systèmes spatiaux - Évaluation des risques",
    "experience.sgp.role": "Stagiaire analyse de données - Société du Grand Paris",
    "experience.sgp.tags": "Analyse de données - Python - Traitement de données",
    "education.title": "Formation",
    "education.centrale.degree": "M.Sc. Mathématiques appliquées - Big Data Management & Analytics",
    "education.centrale.desc": "Projet de recherche big data :",
    "education.centrale.project": "Neural Field Turing Machine pour les équations de Burgers",
    "education.centrale.courses": "machine learning, théorie des graphes, modélisation décisionnelle, analyse visuelle.",
    "education.centrale.tags": "Machine Learning - Mathématiques appliquées - EDP - Théorie des graphes - Big Data",
    "education.csulb.school": "California State University, Long Beach",
    "education.csulb.degree": "Échange - programme de recherche CFD",
    "education.csulb.projectLabel": "Projet CFD :",
    "education.csulb.project": "Comparaison de modèles de choc oblique",
    "education.csulb.desc": "Cours graduate en Computational Fluid Dynamics II, Machine Learning, Propulsion et Engineering Project Management. GPA : 3.75/4.00.",
    "education.csulb.tags": "CFD - Écoulement compressible - Méthodes numériques - Propulsion - Machine Learning",
    "education.estaca.degree": "Diplôme d'ingénieur en aérospatial",
    "education.estaca.desc": "Aérodynamique, mécanique des fluides, propulsion, mécanique du vol, contrôle, modélisation multiphysique et simulation numérique.",
    "education.estaca.tags": "Aérodynamique - Mécanique des fluides - Mécanique du vol - Contrôle - Simulation",
    "projects.title": "Projets associatifs",
    "projects.balloon.desc": "Conception et construction d'une plateforme aéroportée équipée d'instruments destinés à l'observation de la haute atmosphère.",
    "projects.balloon.tags": "Instrumentation - Capteurs - Télémesure - Systèmes embarqués - Haute atmosphère",
    "projects.uav.desc": "Deux participations au challenge étudiant UAV. Première place en 2025 avec un porteur VTOL à voilure fixe réalisant une mission autonome, une détection visuelle de cible et le déploiement d'un drone secondaire.",
    "projects.uav.link": "1ère place en 2025",
    "projects.uav.tests": "Vidéo des tests du concours",
    "projects.uav.tags": "ArduPilot - MAVLink - Python - VTOL - Autonomie",
    "projects.utac.desc": "Participation au développement du système embarqué d'une voiture autonome dans le cadre du défi UTAC 2023.",
    "projects.utac.tags": "ROS - Python - C++ - Systèmes embarqués - Véhicule autonome",
    "projects.dronload.title": "Concours Safran Dronload",
    "projects.dronload.desc": "Création d'un drone quadricoptère autonome capable d'effectuer un parcours avec une charge utile réduite.",
    "projects.dronload.tags": "Drone autonome - Quadricoptère - Systèmes embarqués - Contrôle",
    "skills.title": "Compétences techniques",
    "skills.ml.label": "Machine learning :",
    "skills.ml.items": "PyTorch, modèles de diffusion, U-Nets, computer vision, apprentissage de représentations",
    "skills.scicomp.label": "Calcul scientifique :",
    "skills.scicomp.items": "Python, C, C++, MATLAB, méthodes numériques, HPC, optimisation",
    "skills.sim.label": "Simulation :",
    "skills.sim.items": "CFD, Ansys Fluent, SolidWorks Flow Simulation, XFLR5",
    "skills.uav.label": "Systèmes UAV :",
    "skills.uav.items": "ArduPilot, MAVLink, Mission Planner, voilure fixe / VTOL, essais en vol",
    "skills.eng.label": "Ingénierie :",
    "skills.eng.items": "SolidWorks, CATIA, Fusion 360, capteurs, électronique, prototypage",
    "contact.title": "Contact",
    "contact.desc": "Ouvert en priorité aux opportunités de thèse et de recherche, ainsi qu'aux projets d'ingénierie et de R&D en scientific machine learning, dynamique des fluides et systèmes autonomes.",
    "france": "France"
  },
  en: {
    "nav.home": "Home",
    "nav.pdf": "PDF (1 page)",
    "nav.print": "Print",
    "profile.subtitle": "Aerospace Engineer & M.Sc. Applied Mathematics",
    "about.title": "About",
    "about.p1": "Holder of an M.Sc. in Applied Mathematics from CentraleSupélec and an Aerospace Engineering degree from ESTACA, I work at the intersection of scientific machine learning, fluid dynamics, and autonomous systems.",
    "about.p2": "From score-based generative modeling of DNS turbulent fields (CEA) to automated validation on physical UAVs and simulators (Parrot), I tackle physical problems end to end — from mathematical formulation to operational systems. I focus on generative models for PDE-governed dynamics, turbulence, multiscale representations, and autonomous system control.",
    "interests.title": "Research & technical interests",
    "interests.1": "Generative modeling for physical and dynamical systems",
    "interests.2": "Learning-based modeling and control of dynamical systems",
    "interests.3": "Diffusion and flow-based models",
    "interests.4": "Robotics, UAV autonomy and embedded AI",
    "interests.5": "Scientific machine learning for fluid dynamics",
    "interests.6": "Turbulence, multiphase flows and computational fluid dynamics",
    "experience.title": "Experience",
    "experience.parrot.role": "Automated Test Engineer (contractor via del.dynamic) - Parrot",
    "experience.parrot.desc": "Development and execution of automated tests for physical UAVs and simulators within the automated testing team.",
    "experience.parrot.tags": "Python - Automated testing - UAV - Simulator - HIL / SIL",
    "experience.deldynamic.bannerPrefix": "Founder of",
    "experience.deldynamic.bannerSuffix": "Independent consulting and engineering practice (simulation, CFD, software, and embedded systems).",
    "experience.cea.role": "Research Intern - CEA",
    "experience.cea.desc": "Scientific machine learning for Rayleigh-Taylor instability. Development of score-based diffusion models in PyTorch for 2D physical fields from DNS, including multiscale representations, HPC workflows, and physics-aware validation using statistics and spectra.",
    "experience.cea.repoLabel": "Repository:",
    "experience.iris.role": "Research Engineer Intern - Iris Lab",
    "experience.iris.desc": "Multirotor UAV stabilisation, flight control, instrumentation and laser power-beaming. Work with ArduPilot, MAVLink, Mission Planner, MATLAB and Python, spanning modelling, system integration, bench testing and flight-test preparation.",
    "experience.iris.tags": "ArduPilot - MAVLink - MATLAB - Python - Flight control - Laser",
    "experience.ras.role": "Data Analysis Intern - La Reunion Aerienne et Spatiale",
    "experience.ras.tags": "Data analysis - Space systems - Risk assessment",
    "experience.sgp.role": "Data Analysis Intern - Société du Grand Paris",
    "experience.sgp.tags": "Data analysis - Python - Data processing",
    "education.title": "Education",
    "education.centrale.degree": "M.Sc. Applied Mathematics - Big Data Management & Analytics",
    "education.centrale.desc": "Big data research project:",
    "education.centrale.project": "Neural Field Turing Machine for Burgers equations",
    "education.centrale.courses": "machine learning, graph theory, decision modeling, visual analysis.",
    "education.centrale.tags": "Machine Learning - Applied Mathematics - PDEs - Graph Theory - Big Data",
    "education.csulb.school": "California State University, Long Beach",
    "education.csulb.degree": "Exchange - CFD Research Programme",
    "education.csulb.projectLabel": "CFD project:",
    "education.csulb.project": "Oblique Shock Model Comparison",
    "education.csulb.desc": "Graduate coursework in Computational Fluid Dynamics II, Machine Learning, Propulsion and Engineering Project Management. GPA: 3.75/4.00.",
    "education.csulb.tags": "CFD - Compressible flow - Numerical methods - Propulsion - Machine Learning",
    "education.estaca.degree": "Engineering Degree in Aerospace Engineering",
    "education.estaca.desc": "Aerodynamics, fluid mechanics, propulsion, flight mechanics, control, multiphysics modelling and numerical simulation.",
    "education.estaca.tags": "Aerodynamics - Fluid mechanics - Flight mechanics - Control - Simulation",
    "projects.title": "Associative projects",
    "projects.balloon.desc": "Design and construction of an airborne platform equipped with instruments for upper-atmosphere observation.",
    "projects.balloon.tags": "Instrumentation - Sensors - Telemetry - Embedded systems - Upper atmosphere",
    "projects.uav.desc": "Two participations in the student UAV challenge. First place in 2025 with a VTOL fixed-wing carrier performing an autonomous mission, visual target detection and deployment of a secondary UAV.",
    "projects.uav.link": "1st place in 2025",
    "projects.uav.tests": "Competition test video",
    "projects.uav.tags": "ArduPilot - MAVLink - Python - VTOL - Autonomy",
    "projects.utac.desc": "Contribution to the embedded system development of an autonomous vehicle for the UTAC 2023 challenge.",
    "projects.utac.tags": "ROS - Python - C++ - Embedded systems - Autonomous vehicle",
    "projects.dronload.title": "Safran Dronload Competition",
    "projects.dronload.desc": "Design and build of an autonomous quadcopter UAV capable of completing a course with a compact payload.",
    "projects.dronload.tags": "Autonomous UAV - Quadcopter - Embedded systems - Control",
    "skills.title": "Technical skills",
    "skills.ml.label": "Machine learning:",
    "skills.ml.items": "PyTorch, diffusion models, U-Nets, computer vision, representation learning",
    "skills.scicomp.label": "Scientific computing:",
    "skills.scicomp.items": "Python, C, C++, MATLAB, numerical methods, HPC, optimisation",
    "skills.sim.label": "Simulation:",
    "skills.sim.items": "CFD, Ansys Fluent, SolidWorks Flow Simulation, XFLR5",
    "skills.uav.label": "UAV systems:",
    "skills.uav.items": "ArduPilot, MAVLink, Mission Planner, fixed-wing / VTOL, flight testing",
    "skills.eng.label": "Engineering:",
    "skills.eng.items": "SolidWorks, CATIA, Fusion 360, sensors, electronics, prototyping",
    "contact.title": "Contact",
    "contact.desc": "Primarily open to PhD and research opportunities, as well as engineering and R&D projects in scientific machine learning, fluid dynamics, and autonomous systems.",
    "france": "France"
  }
};

function applyLanguageCv(lang, { persist = true } = {}) {
  const activeLang = cvTranslations[lang] ? lang : "fr";
  const html = document.documentElement;
  const langToggle = document.getElementById("langToggleCv");
  const downloadPdfBtn = document.getElementById("downloadPdfBtn");

  html.lang = activeLang;
  if (persist) {
    localStorage.setItem("siteLanguage", activeLang);
  }

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.getAttribute("data-i18n");
    const translation = cvTranslations[activeLang][key];

    if (translation) {
      element.textContent = translation;
    }
  });

  if (langToggle) {
    langToggle.textContent = `[${activeLang.toUpperCase()}]`;
    langToggle.setAttribute("aria-label", activeLang === "en" ? "Passer en français" : "Switch to English");
  }

  if (downloadPdfBtn) {
    const suffix = activeLang.toUpperCase();
    downloadPdfBtn.setAttribute("href", `assets/pdf/CV_Samuel_Chapuis_${suffix}.pdf`);
  }

  document.dispatchEvent(new CustomEvent("cv:language-applied", { detail: { lang: activeLang } }));
}

document.addEventListener("DOMContentLoaded", () => {
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  const hasUrlLang = Boolean(urlLang && cvTranslations[urlLang]);
  const initialLang = hasUrlLang ? urlLang : (localStorage.getItem("siteLanguage") || "fr");
  applyLanguageCv(initialLang, { persist: !hasUrlLang });

  const langToggle = document.getElementById("langToggleCv");

  if (langToggle) {
    langToggle.addEventListener("click", () => {
      const currentLang = document.documentElement.lang || "fr";
      const nextLang = currentLang === "en" ? "fr" : "en";
      applyLanguageCv(nextLang, { persist: true });
    });
  }
});
