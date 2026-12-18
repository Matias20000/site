let products = [];

const WHATSAPP_NUMBER = '5491123270981';
try {
  localStorage.removeItem('storeCart');
} catch (error) {
  console.error('No se pudo limpiar el almacenamiento anterior del carrito.', error);
}

function loadCatalogProducts() {
  return fetch('productos.json', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : [])
    .then(data => Array.isArray(data)
      ? data
        .filter(product => product.category !== 'Figuras' && product.additionalCategories?.includes('Temporada navideña'))
        .map(product => ({ ...product, description: (product.description || 'Un detalle especial para regalar o disfrutar en casa. Consultá disponibilidad y opciones de personalización.').trim() }))
      : [])
    .catch(() => []);
}

function whatsappUrl(product, quantity) {
  const safeQuantity = Number.isFinite(quantity) ? quantity : 1;
  const message = `Hola! Quiero consultar el precio del modelo "${product.title}"${safeQuantity > 1 ? ` (cantidad: ${safeQuantity})` : ''}. ¿Podrían pasarme información?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function openWhatsApp(product, quantity = 1) {
  window.open(whatsappUrl(product, quantity), '_blank', 'noopener,noreferrer');
}

function getQuantity(input) {
  const quantity = Number.parseInt(input?.value, 10);
  return Number.isFinite(quantity) ? Math.min(99, Math.max(1, quantity)) : 1;
}

const productGrid = document.getElementById('productGrid');
const productTemplate = document.getElementById('productTemplate');
const productFilter = document.getElementById('productFilter');
const carouselList = document.getElementById('carouselList');
const carouselDots = document.getElementById('carouselDots');
const carousel = document.getElementById('carousel');
const carouselPanel = document.getElementById('carouselPanel');
const prevSlide = document.getElementById('prevSlide');
const nextSlide = document.getElementById('nextSlide');
const slideCategory = document.getElementById('slideCategory');
const slideTitle = document.getElementById('slideTitle');
const slideDescription = document.getElementById('slideDescription');
const consultSlideButton = document.getElementById('consultSlideButton');
const slideQuantity = document.getElementById('slideQuantity');

let currentSlideIndex = 0;
let autoPlayTimer = null;

function openProductDetails(product) {
  try {
    sessionStorage.setItem('selectedProduct', JSON.stringify(product));
  } catch (error) {
    console.error('No se pudo guardar el producto para abrir su detalle.', error);
  }
  window.location.href = `product.html?product=${encodeURIComponent(product.id)}`;
}

function renderProducts() {
  productGrid.innerHTML = '';
  const selectedCategory = productFilter?.value || 'Todos';
  const filteredProducts = selectedCategory === 'Todos'
    ? products
    : products.filter(product => selectedCategory === 'Temporada navideña'
      ? product.category === 'Decoración' && product.additionalCategories?.includes(selectedCategory)
      : product.category === selectedCategory);

  if (!filteredProducts.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-products';
    empty.textContent = `No hay productos en la categoría "${selectedCategory}".`;
    productGrid.appendChild(empty);
    return;
  }

  filteredProducts.forEach(product => {
    const card = productTemplate.content.cloneNode(true);
    const item = card.querySelector('.product-card');
    item.tabIndex = 0;
    item.setAttribute('role', 'link');
    item.setAttribute('aria-label', `Abrir detalle de ${product.title}`);
    item.querySelector('.product-category').textContent = product.category;
    item.querySelector('.product-title').textContent = product.title;
    item.querySelector('.product-description').textContent = product.description;
    const colors = Array.isArray(product.colors) ? product.colors.slice(0, 4) : [];
    item.querySelector('.product-colors').textContent = colors.length ? `Colores disponibles: ${colors.join(', ')}` : '';
    item.querySelector('.product-colors').hidden = colors.length === 0;
    item.querySelector('.product-price').textContent = 'Consultar precio';
    const visual = item.querySelector('.product-visual');
    if (product.image) visual.style.backgroundImage = `url("${String(product.image).replaceAll('"', '')}")`;
    else visual.classList.add('no-product-image');

    item.querySelector('.add-button').addEventListener('click', () => openWhatsApp(product));
    item.addEventListener('click', event => {
      if (event.target.closest('button, input, select, textarea, a')) return;
      openProductDetails(product);
    });
    item.addEventListener('keydown', event => {
      if (event.target !== item || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      openProductDetails(product);
    });
    productGrid.appendChild(card);
  });
}

function goToSlide(index) {
  currentSlideIndex = (index + products.length) % products.length;
  carouselList.style.transform = `translateX(${-currentSlideIndex * 100}%)`;
  updateCarouselPanel();
  renderDots();
}

function renderDots() {
  carouselDots.innerHTML = '';
  products.forEach((product, index) => {
    const dot = document.createElement('button');
    dot.className = `carousel-dot${index === currentSlideIndex ? ' active' : ''}`;
    dot.addEventListener('click', () => {
      goToSlide(index);
      resetAutoPlay();
    });
    carouselDots.appendChild(dot);
  });
}

function updateCarouselPanel() {
  const product = products[currentSlideIndex];
  slideCategory.textContent = product.category;
  slideTitle.textContent = product.title;
  slideDescription.textContent = product.description;
  consultSlideButton.onclick = () => openWhatsApp(product, getQuantity(slideQuantity));
}

function renderCarousel() {
  carouselList.innerHTML = '';
  products.forEach(product => {
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.style.backgroundImage = `url("${product.image}")`;
    slide.addEventListener('click', () => openProductDetails(product));
    carouselList.appendChild(slide);
  });
  goToSlide(0);
}

function stopAutoPlay() {
  if (autoPlayTimer) clearInterval(autoPlayTimer);
  autoPlayTimer = null;
}

function resetAutoPlay() {
  stopAutoPlay();
  autoPlayTimer = setInterval(() => goToSlide(currentSlideIndex + 1), 5000);
}

prevSlide.addEventListener('click', () => {
  goToSlide(currentSlideIndex - 1);
  resetAutoPlay();
});
nextSlide.addEventListener('click', () => {
  goToSlide(currentSlideIndex + 1);
  resetAutoPlay();
});
carousel.addEventListener('pointerenter', stopAutoPlay);
carousel.addEventListener('pointerleave', resetAutoPlay);
carouselPanel.addEventListener('click', event => {
  if (event.target.closest('button, input, select, textarea, a')) return;
  openProductDetails(products[currentSlideIndex]);
});
productFilter?.addEventListener('change', renderProducts);

loadCatalogProducts().then(data => {
  products = data;
  renderProducts();
  renderCarousel();
  resetAutoPlay();
});
