/**
 * Lightweight Interactive CLI Layer for del·dynamic
 * Commands: help, ls, cd <section>, open cv, lang <fr|en>, sim <pause|play|reset>, mail, whoami, clear
 */
(() => {
  const form = document.getElementById('cliForm');
  const input = document.getElementById('cliInput');
  const output = document.getElementById('cliOutput');
  const chips = document.querySelectorAll('[data-cli-cmd]');

  if (!form || !input || !output) return;

  const SECTIONS = {
    top: '#top',
    home: '#top',
    services: '#services',
    experiences: '#experiences',
    lab: '#material',
    material: '#material',
    software: '#common-software',
    about: '#about',
    contact: '#contact'
  };

  const COMMANDS = ['help', 'ls', 'cd', 'open', 'lang', 'sim', 'mail', 'whoami', 'clear'];
  const history = [];
  let historyIdx = -1;

  function appendLine(html, cls = '') {
    output.hidden = false;
    const div = document.createElement('div');
    div.className = `cli-line ${cls}`.trim();
    div.innerHTML = html;
    output.appendChild(div);
    output.scrollTop = output.scrollHeight;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function runCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    history.unshift(trimmed);
    if (history.length > 30) history.pop();
    historyIdx = -1;

    appendLine(
      `<span class="cli-p">visitor@del-dynamic:~$</span> <span class="cli-cmd">${escapeHtml(trimmed)}</span>`
    );

    const parts = trimmed.toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1] || '';

    switch (cmd) {
      case 'help':
        appendLine(
          `<span class="c-amber">commands:</span> ` +
          `<span class="c-cyan">ls</span> · ` +
          `<span class="c-cyan">cd &lt;section&gt;</span> · ` +
          `<span class="c-cyan">open cv</span> · ` +
          `<span class="c-cyan">lang fr|en</span> · ` +
          `<span class="c-cyan">sim pause|play|reset</span> · ` +
          `<span class="c-cyan">mail</span> · ` +
          `<span class="c-cyan">whoami</span> · ` +
          `<span class="c-cyan">clear</span>`
        );
        break;

      case 'ls':
        appendLine(
          `<span class="c-green">drwxr-xr-x</span>  ` +
          `<span class="c-cyan">/services</span>  ` +
          `<span class="c-cyan">/experiences</span>  ` +
          `<span class="c-cyan">/lab</span>  ` +
          `<span class="c-cyan">/software</span>  ` +
          `<span class="c-cyan">/about</span>  ` +
          `<span class="c-cyan">/contact</span>  ` +
          `<span class="c-amber">cv-samuel-chapuis.html</span>`
        );
        break;

      case 'cd': {
        const key = arg.replace(/^\/+/, '');
        if (!key || !SECTIONS[key]) {
          appendLine(
            `<span class="c-red">cd:</span> unknown target "${escapeHtml(arg)}". Try: services, experiences, lab, software, about, contact.`
          );
          break;
        }
        const target = document.querySelector(SECTIONS[key]);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          appendLine(`<span class="c-green">[OK]</span> jumped to <span class="c-cyan">/${escapeHtml(key)}</span>`);
        }
        break;
      }

      case 'open':
        if (arg === 'cv' || arg === 'cv-samuel-chapuis.html') {
          appendLine(`<span class="c-green">[OK]</span> opening <span class="c-amber">cv-samuel-chapuis.html</span>...`);
          window.location.href = 'cv-samuel-chapuis.html';
        } else if (arg === 'linkedin') {
          appendLine(`<span class="c-green">[OK]</span> opening LinkedIn...`);
          window.open('https://www.linkedin.com/in/samuel-chapuis-995453221/', '_blank', 'noopener');
        } else if (arg === 'github') {
          appendLine(`<span class="c-green">[OK]</span> opening GitHub...`);
          window.open('https://github.com/Samuel-Chapuis', '_blank', 'noopener');
        } else {
          appendLine(`<span class="c-red">open:</span> try <span class="c-cyan">open cv</span>, <span class="c-cyan">open github</span>, or <span class="c-cyan">open linkedin</span>.`);
        }
        break;

      case 'lang':
        if (arg === 'fr' || arg === 'en') {
          if (typeof window.setSiteLanguage === 'function') {
            window.setSiteLanguage(arg);
            appendLine(`<span class="c-green">[OK]</span> language set to <span class="c-amber">${arg.toUpperCase()}</span>`);
          }
        } else {
          appendLine(`<span class="c-red">lang:</span> specify <span class="c-cyan">fr</span> or <span class="c-cyan">en</span>.`);
        }
        break;

      case 'sim':
        if (!window.flowSim) {
          appendLine(`<span class="c-red">sim:</span> simulation unavailable.`);
          break;
        }
        if (arg === 'pause') {
          window.flowSim.pause();
          appendLine(`<span class="c-amber">[PAUSED]</span> advection_diffusion_2d halted.`);
        } else if (arg === 'play' || arg === 'start' || arg === 'resume') {
          window.flowSim.play();
          appendLine(`<span class="c-green">[RUNNING]</span> advection_diffusion_2d resumed.`);
        } else if (arg === 'reset') {
          window.flowSim.reset();
          appendLine(`<span class="c-green">[OK]</span> scalar field re-initialized.`);
        } else {
          const st = window.flowSim.getState();
          appendLine(
            `sim status: <span class="c-amber">${st.running ? 'RUNNING' : 'PAUSED'}</span> | grid=${st.cols}x${st.rows} | t=${st.simTime}s`
          );
        }
        break;

      case 'mail':
      case 'contact':
        if (typeof window.copyContactEmail === 'function') {
          window.copyContactEmail().then(() => {
            appendLine(`<span class="c-green">[COPIED]</span> samuel.chapuis@del-dynamic.fr`);
          });
        } else {
          appendLine(`<span class="c-cyan">samuel.chapuis@del-dynamic.fr</span>`);
        }
        break;

      case 'whoami':
        appendLine(
          `<span class="c-amber">Samuel Chapuis</span> — aerospace &amp; applied math engineer | CFD, embedded control, scientific ML (Paris, FR)`
        );
        break;

      case 'clear':
        output.innerHTML = '';
        output.hidden = true;
        break;

      default:
        appendLine(
          `<span class="c-red">bash:</span> ${escapeHtml(cmd)}: command not found. Type <span class="c-cyan">help</span>.`
        );
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runCommand(input.value);
    input.value = '';
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (history.length && historyIdx < history.length - 1) {
        e.preventDefault();
        historyIdx++;
        input.value = history[historyIdx];
      }
    } else if (e.key === 'ArrowDown') {
      if (historyIdx > 0) {
        e.preventDefault();
        historyIdx--;
        input.value = history[historyIdx];
      } else if (historyIdx === 0) {
        e.preventDefault();
        historyIdx = -1;
        input.value = '';
      }
    } else if (e.key === 'Tab') {
      const val = input.value.trim().toLowerCase();
      if (val && !val.includes(' ')) {
        const match = COMMANDS.find((c) => c.startsWith(val));
        if (match) {
          e.preventDefault();
          input.value = match + (match === 'cd' || match === 'open' || match === 'lang' || match === 'sim' ? ' ' : '');
        }
      }
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const cmd = chip.getAttribute('data-cli-cmd');
      if (cmd) {
        runCommand(cmd);
        input.focus();
      }
    });
  });
})();
