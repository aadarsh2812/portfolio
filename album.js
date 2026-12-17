(() => {
  const viewer = document.getElementById('img-lightbox');
  if (!viewer.showModal) return;
  const picture = viewer.querySelector('img');
  const caption = viewer.querySelector('p');
  const counter = viewer.querySelector('output');
  let images = [], current = 0;
  function display(index) {
    current = (index + images.length) % images.length;
    picture.src = images[current].src;
    picture.alt = images[current].alt;
    caption.textContent = picture.alt;
    counter.textContent = (current + 1) + ' / ' + images.length;
  }
  const selector = '.album img,.cert-img-wrap img,.cert-img-card img,.exp-right-img,.achi-right-img,.project-thumbnail,.portrait img';
  for (const image of document.querySelectorAll(selector)) {
    const anchor = image.closest('a');
    if (anchor && !image.closest('.album')) continue;
    const trigger = anchor || image;
    if (!anchor) {
      image.tabIndex = 0;
      image.setAttribute('role','button');
      image.setAttribute('aria-label','Enlarge ' + image.alt);
      image.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          image.click();
        }
      });
    }
    trigger.style.cursor = 'zoom-in';
    trigger.addEventListener('click', event => {
      event.preventDefault();
      const group = image.closest('.album,.certs-carousel-wrapper,section');
      images = group ? Array.from(group.querySelectorAll(selector)) : [image];
      display(images.indexOf(image));
      viewer.showModal();
    });
  }
  viewer.querySelector('.lightbox-close').onclick = () => viewer.close();
  viewer.onclick = event => { if(event.target === viewer) viewer.close(); };
  viewer.querySelector('[data-next]').onclick = () => display(current+1);
  viewer.querySelector('[data-prev]').onclick = () => display(current-1);
  viewer.onkeydown = event => {
    if (event.key === 'ArrowRight') display(current+1);
    if (event.key === 'ArrowLeft') display(current-1);
  };
})();