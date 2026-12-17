(() => {
  const map = document.querySelector(".entry-map");
  const art = map?.querySelector(".entry-map-art");
  const footer = document.querySelector(".entry-footer");
  if (!art || !footer) return;

  const width = 1200;
  const height = 800;
  const dockRadius = 34;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const docks = [
    { x: 865, y: 408, link: art.querySelector(".entry-pin-morph") },
    { x: 695, y: 597, link: art.querySelector(".entry-pin-mento") },
    { x: 1050, y: 655, link: art.querySelector(".entry-pin-projects") }
  ].filter(site => site.link);
  const keyDirections = new Map([
    ["arrowleft", [-1, 0]], ["a", [-1, 0]],
    ["arrowright", [1, 0]], ["d", [1, 0]],
    ["arrowup", [0, -1]], ["w", [0, -1]],
    ["arrowdown", [0, 1]], ["s", [0, 1]]
  ]);
  const held = new Set();
  const boat = { x: 880, y: 665, vx: 0, vy: 0, bearing: 0 };
  let waypoint;
  let frame = 0;
  let previousTime;
  let nearestDock;

  const toggle = document.createElement("button");
  toggle.className = "entry-directory-button voyage-toggle";
  toggle.type = "button";
  toggle.textContent = "Pilot boat";
  toggle.setAttribute("aria-controls", "world-voyage");
  toggle.setAttribute("aria-expanded", "false");

  const instructions = document.createElement("div");
  instructions.id = "voyage-instructions";
  instructions.className = "voyage-instructions";
  instructions.hidden = true;
  instructions.innerHTML = '<p>Tap the water or steer with arrow keys or WASD. Approach a buoy to dock.</p><p role="status"></p>';
  const status = instructions.querySelector('[role="status"]');

  const helm = document.createElement("div");
  helm.id = "world-voyage";
  helm.className = "voyage-helm";
  helm.setAttribute("role", "group");
  helm.setAttribute("aria-label", "Boat controls");
  helm.setAttribute("aria-describedby", instructions.id);
  helm.tabIndex = 0;
  helm.hidden = true;
  helm.innerHTML = `
    <svg viewBox="0 0 1200 800" aria-hidden="true">
      <g class="voyage-buoys" fill="#071316" stroke="#ffc672" stroke-width="3">
        ${docks.map(({ x, y }) => '<circle cx="' + x + '" cy="' + y + '" r="10"/>').join("")}
      </g>
      <circle class="voyage-waypoint" r="9" fill="none" stroke="#ffe0a6" stroke-width="2" visibility="hidden"/>
      <g class="voyage-boat">
        <path class="voyage-wake" d="M-13 9l-17 9m17-27l-17-9" fill="none" stroke="#85c9c0" stroke-width="2" opacity="0"/>
        <path d="M19 0L1 11h-14V-11H1Z" fill="#f6ecda" stroke="#071316" stroke-width="3"/>
        <path d="M9 0L-3 5h-5V-5h5Z" fill="#765029"/>
      </g>
    </svg>`;
  const marker = helm.querySelector(".voyage-boat");
  const wake = helm.querySelector(".voyage-wake");
  const targetMarker = helm.querySelector(".voyage-waypoint");

  const style = document.createElement("style");
  style.textContent = `
    .voyage-toggle { letter-spacing: inherit; white-space: nowrap }
    .voyage-actions { display: flex; gap: .45rem; flex-wrap: wrap }
    .voyage-instructions { flex-basis: 100%; letter-spacing: normal; color: #f6ecda }
    .voyage-instructions p + p:empty { display: none }
    .entry-footer:has(.voyage-instructions:not([hidden])) { flex-wrap: wrap }
    .voyage-helm { position: absolute; inset: 0; pointer-events: auto; cursor: crosshair }
    .voyage-helm:focus-visible { outline: 2px solid #ffc672; outline-offset: -3px }
    .voyage-helm svg { width: 100%; height: 100%; display: block; pointer-events: none }
    .entry-map-art:has(.voyage-helm) .entry-pin { z-index: 1 }
  `;
  document.head.append(style);
  const actions = document.createElement("div");
  actions.className = "voyage-actions";
  const directory = footer.querySelector(".entry-directory-button");
  if (directory) {
    directory.before(actions);
    actions.append(directory);
  } else {
    footer.append(actions);
  }
  actions.append(toggle);
  footer.append(instructions);
  art.append(helm);

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    waypoint = undefined;
    boat.vx = 0;
    boat.vy = 0;
    held.clear();
  }

  function setActive(active) {
    stop();
    helm.hidden = !active;
    instructions.hidden = !active;
    toggle.setAttribute("aria-expanded", String(active));
    toggle.textContent = active ? "Leave helm" : "Pilot boat";
    if (active) {
      render();
      helm.focus({ preventScroll: true });
      helm.scrollIntoView({ block: "nearest" });
    }
  }

  function openDock(dock) {
    setActive(false);
    dock.link.click();
    const destination = document.getElementById(dock.link.hash.slice(1));
    if (destination) {
      if (!destination.hasAttribute("tabindex")) destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
  }

  function render() {
    const speed = Math.hypot(boat.vx, boat.vy);
    if (speed > 12) boat.bearing = Math.atan2(boat.vy, boat.vx) * 180 / Math.PI;
    marker.setAttribute("transform", `translate(${boat.x} ${boat.y}) rotate(${boat.bearing})`);
    wake.setAttribute("opacity", Math.min(speed / 190, 0.75));
    targetMarker.setAttribute("visibility", waypoint ? "visible" : "hidden");
    if (waypoint) {
      targetMarker.setAttribute("cx", waypoint.x);
      targetMarker.setAttribute("cy", waypoint.y);
    }
    const dock = docks.find(site => Math.hypot(site.x - boat.x, site.y - boat.y) < dockRadius);
    if (dock !== nearestDock) {
      nearestDock = dock;
      status.textContent = dock ? `At the ${dock.link.textContent.trim()} buoy. Press Enter or tap the buoy to dock.` : "";
    }
  }

  function move(x, y) {
    boat.x = Math.max(560, Math.min(1160, x));
    boat.y = Math.max(120, Math.min(730, y));
    render();
  }

  function tick(time) {
    const dt = Math.min((time - (previousTime ?? time - 16)) / 1000, .04);
    previousTime = time;
    let dx = 0;
    let dy = 0;
    for (const key of held) {
      const [x, y] = keyDirections.get(key);
      dx += x;
      dy += y;
    }

    if (waypoint) {
      dx = waypoint.x - boat.x;
      dy = waypoint.y - boat.y;
      if (Math.hypot(dx, dy) < 10) {
        const target = waypoint;
        stop();
        move(target.x, target.y);
        if (target.dock) openDock(target.dock);
        return;
      }
    }

    const distance = Math.hypot(dx, dy);
    const speed = waypoint ? Math.min(205, 3 * distance + 20) : 205;
    const response = 1 - Math.exp(-5.5 * dt);
    boat.vx += ((distance ? speed * dx / distance : 0) - boat.vx) * response;
    boat.vy += ((distance ? speed * dy / distance : 0) - boat.vy) * response;
    move(boat.x + boat.vx * dt, boat.y + boat.vy * dt);

    if (held.size || waypoint || Math.hypot(boat.vx, boat.vy) > 1) {
      frame = requestAnimationFrame(tick);
    } else {
      stop();
      render();
    }
  }

  toggle.addEventListener("click", () => setActive(helm.hidden));
  helm.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      setActive(false);
      toggle.focus();
    }
    if (key === "enter" && nearestDock) openDock(nearestDock);
    if (!keyDirections.has(key)) return;
    event.preventDefault();
    waypoint = undefined;
    if (reducedMotion.matches) {
      const [dx, dy] = keyDirections.get(key);
      boat.bearing = Math.atan2(dy, dx) * 180 / Math.PI;
      move(boat.x + 20 * dx, boat.y + 20 * dy);
    } else {
      held.add(key);
      if (!frame) frame = requestAnimationFrame(tick);
    }
  });
  helm.addEventListener("keyup", event => held.delete(event.key.toLowerCase()));
  helm.addEventListener("blur", () => {
    held.clear();
    if (!waypoint) {
      stop();
      render();
    }
  });
  reducedMotion.addEventListener("change", () => {
    stop();
    if (!helm.hidden) render();
  });
  helm.addEventListener("click", event => {
    const bounds = helm.getBoundingClientRect();
    const x = Math.max(560, Math.min(1160, width * (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(120, Math.min(730, height * (event.clientY - bounds.top) / bounds.height));
    const dock = docks.find(site => Math.hypot(site.x - x, site.y - y) < dockRadius);
    if (dock && (dock === nearestDock || reducedMotion.matches)) {
      openDock(dock);
    } else if (reducedMotion.matches) {
      move(x, y);
    } else {
      held.clear();
      waypoint = dock ? { x: dock.x, y: dock.y, dock } : { x, y };
      if (!frame) frame = requestAnimationFrame(tick);
    }
  });
  for (const dock of docks) {
    dock.link.addEventListener("click", () => {
      if (!helm.hidden) setActive(false);
    });
  }
})();

