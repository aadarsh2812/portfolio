(() => {
  const footer = document.querySelector(".entry-footer");
  if (!footer || typeof HTMLDialogElement === "undefined" ||
      typeof HTMLDialogElement.prototype.showModal !== "function") return;

  const destinations = [
    ["My Room", "About", "about"],
    ["Silicon Lab", "MORPH chip design", "morph-lab"],
    ["Product Studio", "MENTO case study", "mento-lab"],
    ["Arcade", "FPGA Pong", "project-pong", "pong"],
    ["Digital Lab", "Cache memory", "project-cache", "cache"],
    ["Research Centre", "Sleep staging and publication", "research"],
    ["Sleep Lab", "EEG and model comparison", "project-sleep", "sleep"],
    ["Industry Zone", "Internships", "experience"],
    ["Hall of Fame", "Awards and certificates", "highlights"],
    ["Workshop", "Skills and tools", "skills"],
    ["Innovation Hub", "Product development", "product-work"],
    ["Logistics Lab", "Parcel tracking", "project-parcel", "parcel"],
    ["Memory Lane", "Photos and milestones", "gallery"],
    ["Communication Station", "Contact and social links", "contact"]
  ];

  const dialog = document.createElement("dialog");
  dialog.id = "world-directory";
  dialog.setAttribute("aria-labelledby", "world-directory-title");
  dialog.innerHTML = `
    <header class="directory-header">
      <h2 id="world-directory-title">All destinations</h2>
      <form method="dialog"><button type="submit" autofocus>Close</button></form>
    </header>
    <ul class="directory-list"></ul>
  `;

  const list = dialog.querySelector(".directory-list");
  const projectButtons = new Map();

  for (const [name, description, fragment, project] of destinations) {
    const target = project
      ? document.querySelector(`#project-lab [data-pl="${project}"]`)
      : document.getElementById(fragment);
    if (!target) continue;

    if (project) {
      target.id ||= fragment;
      projectButtons.set("#" + target.id, target);
    }

    const item = document.createElement("li");
    const link = document.createElement("a");
    const detail = document.createElement("span");
    link.href = "#" + target.id;
    link.textContent = name;
    detail.textContent = description;
    link.append(detail);
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      dialog.close();
      if (project && target.getAttribute("aria-pressed") !== "true") target.click();
      requestAnimationFrame(() => {
        if (!project && !target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      });
    });
    item.append(link);
    list.append(item);
  }

  const selectProjectFromHash = () => {
    const target = projectButtons.get(location.hash);
    if (target && target.getAttribute("aria-pressed") !== "true") target.click();
  };
  window.addEventListener("hashchange", selectProjectFromHash);
  selectProjectFromHash();
  const studyLink = document.querySelector('[data-study-link]');
  if(studyLink) studyLink.href = '#project-sleep';

  const button = document.createElement("button");
  button.type = "button";
  button.className = "entry-directory-button";
  button.textContent = "All destinations";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", dialog.id);
  button.addEventListener("click", () => dialog.showModal());

  const style = document.createElement("style");
  style.textContent = `
    .entry-directory-button,
    #world-directory button {
      min-height: 44px;
      padding: .35rem .7rem;
      border: 1px solid #ffc672;
      border-radius: 0;
      background: #071316;
      color: #ffc672;
      font: inherit;
      cursor: pointer;
    }
    .entry-directory-button:hover,
    #world-directory button:hover {
      background: #ffc672;
      color: #071316;
    }
    #world-directory {
      width: min(43rem, calc(100% - 1.5rem));
      max-height: min(46rem, calc(100% - 1.5rem));
      padding: 0;
      overflow: hidden;
      border: 1px solid #657b74;
      background: #0c2226;
      color: #f6ecda;
    }
    #world-directory[open] {
      display: flex;
      flex-direction: column;
    }
    #world-directory::backdrop {
      background: rgb(3 11 13 / 80%);
    }
    #world-directory .directory-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 1rem clamp(.85rem, 4vw, 1.6rem);
      border-bottom: 1px solid #657b74;
    }
    #world-directory h2 {
      margin: 0;
      color: inherit;
      font: 500 clamp(1.4rem, 4vw, 2.3rem)/1.15 var(--font-heading, Georgia);
      text-transform: none;
    }
    #world-directory .directory-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
      overflow: auto;
      overscroll-behavior: contain;
      gap: .35rem 1.1rem;
      margin: 0;
      padding: .7rem clamp(.85rem, 4vw, 1.6rem) 1rem;
      list-style: none;
    }
    #world-directory a {
      display: grid;
      min-height: 50px;
      align-content: center;
      padding: .3rem .5rem;
      border-bottom: 1px solid #a9c6bc38;
      color: #f6ecda;
      font-weight: 600;
      line-height: 1.35;
    }
    #world-directory a:hover {
      background: #183639;
      color: #ffc672;
      text-decoration: none;
    }
    #world-directory a span {
      color: #bccfc5;
      font-size: .81rem;
      font-weight: 400;
    }
    .entry-directory-button:focus-visible,
    #world-directory :is(a, button):focus-visible {
      outline: 2px solid #ffc672;
      outline-offset: 2px;
    }
    #project-lab [data-pl][id] {
      scroll-margin-top: 8rem;
    }
  `;
  document.head.append(style);
  document.body.append(dialog);
  footer.querySelector("p")?.replaceWith(button);
  if (!button.isConnected) footer.prepend(button);
})();
