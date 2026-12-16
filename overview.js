const directory = document.querySelector('.station-nav details');
document.addEventListener('click', event => {
  if (!directory.querySelector('summary').contains(event.target)) directory.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && directory.open) {
    directory.open = false;
    directory.querySelector('summary').focus();
  }
});
function focusDestination() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !target.matches('section')) return;
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  target.scrollIntoView();
}
window.addEventListener('hashchange', focusDestination);
window.addEventListener('load', focusDestination);

const mapArt = document.querySelector('.entry-map-art');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
mapArt.addEventListener('click', event => {
  const pin = event.target.closest('.entry-pin');
  if (!pin || reduceMotion.matches || !mapArt.animate || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  mapArt.getAnimations().forEach(animation => animation.cancel());
  mapArt.style.transformOrigin = pin.offsetLeft + 'px ' + pin.offsetTop + 'px';
  const flight = mapArt.animate([{transform:'scale(1)'},{transform:'scale(1.32)'}],{duration:240,easing:'ease-in-out'});
  flight.onfinish = () => {location.hash = pin.hash};
});

const evidence = [
  [/User Research|MVP Thinking|Product Roadmapping|Stakeholder Management|ESP32|BLE \/ Wi-Fi/, 'MENTO', 'mento-lab', 'The team used 130+ interviews to guide three prototype iterations, moving from a chest strap to a connected two-node wearable.'],
  [/Verilog HDL|MAC Unit|RTL-to-GDSII|Floorplanning|Place & Route|Logic Synthesis|Verilog Testbenches|Corner Case Testing|Functional Simulation|Modular RTL|Icarus|Register File|OpenLane|Yosys/, 'MORPH', 'morph-lab', 'The signed multiply-accumulate datapath runs over two clock edges. Inspect the layout and step through recorded test vectors.'],
  [/Quartus|Altera DE2|VGA Timing|Sprite Rendering/, 'FPGA Pong', 'project-pong', 'A Cyclone II FPGA generates VGA timing and draws the paddles, ball and score. Try the browser adaptation.'],
  [/Parameterized Design|FSM Design/, 'Cache controller', 'project-cache', 'Trace how a memory request moves through lookup, write-back and refill.']
];
document.querySelectorAll('#skills .skills-icon-list').forEach((list, index) => {
  const note = document.createElement('p');
  note.className = 'skill-evidence';
  note.id = 'evidence-' + index;
  note.hidden = true;
  list.after(note);
  for(const chip of list.children){
    const match = evidence.find(([pattern]) => pattern.test(chip.textContent));
    if(!match) continue;
    const [,name,id,description] = match;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls',note.id);
    button.setAttribute('aria-expanded','false');
    button.append(...chip.childNodes);
    chip.append(button);
    button.onclick = () => {
      const close = button.getAttribute('aria-expanded') === 'true';
      list.querySelectorAll('button').forEach(other=>other.setAttribute('aria-expanded',String(other===button && !close)));
      note.hidden = close;
      const link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = name + ' ↗';
      note.replaceChildren(description + ' ',link);
    };
  }
});
