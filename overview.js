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
