document.addEventListener("DOMContentLoaded", () => {
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  updateDeldynamicPeriod();
  setupOnePageControls();
});

document.addEventListener("cv:language-applied", (event) => {
  updateDeldynamicPeriod(event.detail.lang);
  if (document.body.classList.contains("onepage-mode")) {
    requestAnimationFrame(fitOnePageScale);
  }
});

function updateDeldynamicPeriod(lang = document.documentElement.lang || "fr") {
  const period = document.getElementById("deldynamicPeriod");

  if (!period) {
    return;
  }

  const start = new Date(2024, 10, 1);
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();

  if (now.getDate() < start.getDate()) {
    months -= 1;
  }

  const safeMonths = Math.max(0, months);
  const years = Math.floor(safeMonths / 12);
  const remainingMonths = safeMonths % 12;
  const isEnglish = lang === "en";
  const since = isEnglish ? "Since Nov 2024" : "Depuis nov. 2024";
  const duration = formatDuration(years, remainingMonths, isEnglish);

  period.textContent = duration ? `${since} · ${duration}` : since;
}

function formatDuration(years, months, isEnglish) {
  const parts = [];

  if (years > 0) {
    parts.push(isEnglish ? `${years} yr${years > 1 ? "s" : ""}` : `${years} an${years > 1 ? "s" : ""}`);
  }

  if (months > 0) {
    parts.push(isEnglish ? `${months} mo${months > 1 ? "s" : ""}` : `${months} mois`);
  }

  return parts.join(" ");
}

/* ==========================================================================
   One-Page A4 Layout Controller (Print & ?mode=onepage Preview)
   ========================================================================== */

let onePageState = null;

function setupOnePageControls() {
  const printBtn = document.getElementById("printCvBtn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  const params = new URLSearchParams(window.location.search);
  const isOnePagePreview = params.get("mode") === "onepage";

  if (isOnePagePreview) {
    enableOnePageLayout({ showToolbar: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(fitOnePageScale));
    }
  }

  window.addEventListener("beforeprint", () => {
    if (!document.body.classList.contains("onepage-mode")) {
      enableOnePageLayout({ showToolbar: false });
    }
    fitOnePageScale();
  });

  window.addEventListener("afterprint", () => {
    if (!isOnePagePreview) {
      restoreWebLayout();
    }
  });
}

function enableOnePageLayout({ showToolbar = false } = {}) {
  if (onePageState) {
    return;
  }

  const page = document.querySelector(".page");
  const sidebar = page ? page.querySelector(".sidebar") : null;
  const content = page ? page.querySelector("main.content") : null;
  const footer = content ? content.querySelector(".cv-footer") : null;
  const topStripe = document.querySelector(".sunset-stripe:not(.sunset-stripe--tall)");
  const bottomStripe = document.querySelector(".sunset-stripe--tall");

  if (!page || !sidebar || !content) {
    return;
  }

  const originalContentOrder = Array.from(content.children);
  const projectsSection = document.getElementById("section-projects");
  const projectsArticles = projectsSection
    ? Array.from(projectsSection.querySelectorAll(":scope > article.project"))
    : [];

  // Wrap sheet (top stripe + page + bottom stripe) for exact A4 sizing
  const sheet = document.createElement("div");
  sheet.className = "onepage-sheet";
  if (topStripe) {
    topStripe.parentNode.insertBefore(sheet, topStripe);
    sheet.appendChild(topStripe);
  } else {
    page.parentNode.insertBefore(sheet, page);
  }
  sheet.appendChild(page);
  if (bottomStripe) {
    sheet.appendChild(bottomStripe);
  }

  // Optional screen preview toolbar
  let toolbar = null;
  if (showToolbar) {
    toolbar = buildPreviewToolbar();
    sheet.parentNode.insertBefore(toolbar, sheet);
  }

  // Build independent left and right columns
  const colLeft = document.createElement("div");
  colLeft.className = "onepage-col-left";

  const colRight = document.createElement("div");
  colRight.className = "onepage-col-right";

  const leftIds = ["section-skills", "section-interests"];
  const rightIds = ["section-about", "section-experience", "section-education", "section-projects"];

  colLeft.appendChild(sidebar);
  leftIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      colLeft.appendChild(el);
    }
  });

  rightIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      colRight.appendChild(el);
    }
  });

  // Pack the 4 associative projects into a compact 2x2 grid
  let projectsGrid = null;
  if (projectsSection && projectsArticles.length > 0) {
    projectsGrid = document.createElement("div");
    projectsGrid.className = "onepage-projects-grid";
    projectsArticles.forEach((article) => projectsGrid.appendChild(article));
    projectsSection.appendChild(projectsGrid);
  }

  content.style.display = "none";
  page.appendChild(colLeft);
  page.appendChild(colRight);
  if (footer) {
    page.appendChild(footer);
  }

  document.body.classList.add("onepage-mode");

  onePageState = {
    sheet,
    toolbar,
    page,
    sidebar,
    content,
    footer,
    topStripe,
    bottomStripe,
    colLeft,
    colRight,
    projectsSection,
    projectsGrid,
    projectsArticles,
    originalContentOrder,
  };

  requestAnimationFrame(fitOnePageScale);
}

function restoreWebLayout() {
  if (!onePageState) {
    return;
  }

  const {
    sheet,
    toolbar,
    page,
    sidebar,
    content,
    topStripe,
    bottomStripe,
    colLeft,
    colRight,
    projectsSection,
    projectsGrid,
    projectsArticles,
    originalContentOrder,
  } = onePageState;

  document.body.classList.remove("onepage-mode");
  page.style.transform = "";
  page.style.width = "";

  if (projectsSection && projectsGrid) {
    projectsArticles.forEach((article) => projectsSection.appendChild(article));
    projectsGrid.remove();
  }

  page.insertBefore(sidebar, content);
  originalContentOrder.forEach((node) => content.appendChild(node));
  content.style.display = "";

  colLeft.remove();
  colRight.remove();

  if (toolbar) {
    toolbar.remove();
  }

  const parent = sheet.parentNode;
  if (topStripe) {
    parent.insertBefore(topStripe, sheet);
  }
  parent.insertBefore(page, sheet);
  if (bottomStripe) {
    parent.insertBefore(bottomStripe, sheet);
  }
  sheet.remove();

  onePageState = null;
}

function fitOnePageScale() {
  if (!onePageState) {
    return;
  }

  const { sheet, page, topStripe, bottomStripe } = onePageState;
  page.style.transform = "";
  page.style.width = "";

  const stripesHeight =
    (topStripe ? topStripe.getBoundingClientRect().height : 0) +
    (bottomStripe ? bottomStripe.getBoundingClientRect().height : 0);
  const availableHeight = sheet.getBoundingClientRect().height - stripesHeight;
  const neededHeight = page.scrollHeight;

  if (availableHeight > 0 && neededHeight > availableHeight + 1) {
    const scale = Math.max(0.88, availableHeight / neededHeight);
    page.style.transformOrigin = "top left";
    page.style.transform = `scale(${scale.toFixed(4)})`;
    page.style.width = `${(100 / scale).toFixed(3)}%`;
  }
}

function buildPreviewToolbar() {
  const toolbar = document.createElement("div");
  toolbar.className = "onepage-toolbar";

  const label = document.createElement("span");
  label.textContent = "del·dynamic // A4 one-page preview";

  const actions = document.createElement("div");
  actions.className = "onepage-toolbar-actions";

  const backLink = document.createElement("a");
  backLink.className = "tui-btn tui-btn--compact";
  backLink.href = "cv-samuel-chapuis.html";
  backLink.textContent = "CV Web";

  const langBtn = document.createElement("button");
  langBtn.className = "tui-btn tui-btn--compact";
  langBtn.type = "button";
  langBtn.textContent = `[${(document.documentElement.lang || "fr").toUpperCase()}]`;
  langBtn.addEventListener("click", () => {
    const nextLang = (document.documentElement.lang || "fr") === "en" ? "fr" : "en";
    if (typeof applyLanguageCv === "function") {
      applyLanguageCv(nextLang, { persist: false });
    }
    langBtn.textContent = `[${nextLang.toUpperCase()}]`;
  });

  const printBtn = document.createElement("button");
  printBtn.className = "tui-btn tui-btn--compact tui-btn--primary";
  printBtn.type = "button";
  printBtn.textContent = "Imprimer / PDF";
  printBtn.addEventListener("click", () => window.print());

  actions.append(backLink, langBtn, printBtn);
  toolbar.append(label, actions);
  return toolbar;
}
