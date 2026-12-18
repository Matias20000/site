let products = [];

const WHATSAPP_NUMBER = '5491123270981';
try {
  localStorage.removeItem('storeCart');
} catch (error) {
  console.error('No se pudo limpiar el almacenamiento anterior del carrito.', error);
}

function loadCatalogProducts() {
  return fetch('productos.json', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error(`No se pudo cargar el catálogo (${response.status}).`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data) || !data.length) throw new Error('El catálogo no contiene productos.');
      return data
        .filter(product => product.category !== 'Figuras' && product.additionalCategories?.includes('Temporada navideña'))
        .map(product => ({
          ...product,
          description: (product.description || 'Un detalle especial para regalar o disfrutar en casa. Consultá disponibilidad y opciones de personalización.').trim(),
        }));
    });
}

const zoomImage = document.getElementById('zoomImage');
const zoomSlider = document.getElementById('zoomSlider');
const detailCategory = document.getElementById('detailCategory');
const detailTitle = document.getElementById('detailTitle');
const detailPrice = document.getElementById('detailPrice');
const detailDescription = document.getElementById('detailDescription');
const detailColors = document.getElementById('detailColors');
const detailSource = document.getElementById('detailSource');
const detailConsultButton = document.getElementById('detailConsultButton');
const detailQuantity = document.getElementById('detailQuantity');

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function getSelectedProduct(productId) {
  if (!productId) return null;
  try {
    const savedProduct = sessionStorage.getItem('selectedProduct');
    const product = savedProduct ? JSON.parse(savedProduct) : null;
    return product?.id === productId && product.category !== 'Figuras' && product.additionalCategories?.includes('Temporada navideña') ? product : null;
  } catch (error) {
    console.error('No se pudo recuperar el producto seleccionado.', error);
    return null;
  }
}

function getDetailQuantity() {
  const quantity = Number.parseInt(detailQuantity?.value, 10);
  return Number.isFinite(quantity) ? Math.min(99, Math.max(1, quantity)) : 1;
}

function openWhatsApp(product) {
  const quantity = getDetailQuantity();
  const message = `Hola! Quiero consultar el precio del modelo "${product.title}"${quantity > 1 ? ` (cantidad: ${quantity})` : ''}. ¿Podrían pasarme información?`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
}

function initializeProduct() {
  const productId = getQueryParam('product');
  const product = products.find(item => item.id === productId);
  if (!product) {
    zoomImage.style.background = 'radial-gradient(circle, rgba(124,156,255,0.1), rgba(4,8,18,0.98))';
    detailTitle.textContent = 'Producto no encontrado';
    detailDescription.textContent = 'Regresa a la tienda para seleccionar un producto válido.';
    detailPrice.textContent = '';
    detailCategory.textContent = 'Error';
    detailConsultButton.disabled = true;
    return;
  }

  if (product.image) zoomImage.style.backgroundImage = `url("${String(product.image).replaceAll('"', '')}")`;
  else zoomImage.classList.add('no-product-image');
  detailCategory.textContent = product.category;
  detailTitle.textContent = product.title;
  detailDescription.textContent = product.description;
  detailPrice.textContent = 'Consultar precio';
  const colors = Array.isArray(product.colors) ? product.colors.slice(0, 4) : [];
  detailColors.textContent = colors.length ? `Colores disponibles: ${colors.join(', ')}` : '';
  detailColors.hidden = colors.length === 0;
  detailSource.href = product.sourceUrl || '';
  detailSource.hidden = !product.sourceUrl;
  detailConsultButton.addEventListener('click', () => openWhatsApp(product));
  detailQuantity?.addEventListener('input', () => {
    detailQuantity.value = getDetailQuantity();
  });
}

function updateZoom(event) {
  const rect = zoomImage.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  zoomImage.style.backgroundPosition = `${x}% ${y}%`;
}

zoomImage.addEventListener('mousemove', updateZoom);
zoomImage.addEventListener('mouseleave', () => {
  zoomImage.style.backgroundPosition = 'center';
});
zoomSlider.addEventListener('input', () => {
  zoomImage.style.backgroundSize = `${zoomSlider.value}%`;
});

function showCatalogLoadError(error) {
  console.error('No se pudo cargar el detalle del producto.', error);
  zoomImage.style.background = 'radial-gradient(circle, rgba(124,156,255,0.1), rgba(4,8,18,0.98))';
  detailTitle.textContent = 'No se pudo cargar el producto';
  detailDescription.textContent = 'Regresa a la tienda y vuelve a seleccionar el producto.';
  detailPrice.textContent = '';
  detailCategory.textContent = 'Error';
  detailConsultButton.disabled = true;
}

const selectedProduct = getSelectedProduct(getQueryParam('product'));
if (selectedProduct) {
  products = [selectedProduct];
  initializeProduct();
} else {
  loadCatalogProducts()
    .then(data => {
      products = data;
      initializeProduct();
    })
    .catch(showCatalogLoadError);
}
