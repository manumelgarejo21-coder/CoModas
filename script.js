const KEY_PRODUCTS = "comodas_products";
const KEY_SALES = "comodas_sales";
const KEY_PIN = "comodas_pin";

let productos = JSON.parse(localStorage.getItem(KEY_PRODUCTS) || "[]");
let ventas = JSON.parse(localStorage.getItem(KEY_SALES) || "[]");

function money(value) {
  const n = Number(value || 0);
  return "Gs. " + n.toLocaleString("es-PY");
}

function save() {
  localStorage.setItem(KEY_PRODUCTS, JSON.stringify(productos));
  localStorage.setItem(KEY_SALES, JSON.stringify(ventas));
}

function login() {
  const savedPin = localStorage.getItem(KEY_PIN) || "1234";
  const pin = document.getElementById("pinInput").value.trim();

  if (pin === savedPin) {
    sessionStorage.setItem("comodas_logged", "yes");
    document.getElementById("login").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    renderAll();
  } else {
    alert("PIN incorrecto");
  }
}

function logout() {
  sessionStorage.removeItem("comodas_logged");
  document.getElementById("app").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
  document.getElementById("pinInput").value = "";
}

function showTab(id, btn) {
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active-panel"));
  document.getElementById(id).classList.add("active-panel");

  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");

  renderAll();
}

function readImage(file) {
  return new Promise((resolve) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

async function guardarProducto(event) {
  event.preventDefault();

  const fotoFile = document.getElementById("foto").files[0];
  const foto = await readImage(fotoFile);

  const producto = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    foto,
    nombre: document.getElementById("nombre").value.trim(),
    categoria: document.getElementById("categoria").value.trim(),
    precio: Number(document.getElementById("precio").value || 0),
    costo: Number(document.getElementById("costo").value || 0),
    stock: Number(document.getElementById("stock").value || 0),
    descripcion: document.getElementById("descripcion").value.trim(),
    creado: new Date().toISOString()
  };

  productos.unshift(producto);
  save();
  event.target.reset();
  renderAll();
  alert("Producto guardado");
}

function renderProductos() {
  const cont = document.getElementById("productosLista");
  const q = (document.getElementById("buscarProducto")?.value || "").toLowerCase().trim();

  const filtrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    (p.categoria || "").toLowerCase().includes(q)
  );

  if (!filtrados.length) {
    cont.className = "product-grid empty";
    cont.textContent = "Todavía no hay productos para mostrar.";
    return;
  }

  cont.className = "product-grid";
  cont.innerHTML = filtrados.map(p => `
    <article class="product-card">
      ${p.foto ? `<img src="${p.foto}" alt="${escapeHtml(p.nombre)}">` : `<div class="no-img">Sin foto</div>`}
      <div class="product-info">
        <h3>${escapeHtml(p.nombre)}</h3>
        <p class="meta">${escapeHtml(p.categoria || "Sin categoría")}</p>
        <p class="price">${money(p.precio)}</p>
        <p class="meta">Costo: ${money(p.costo)} · Stock: ${p.stock}</p>
        ${p.descripcion ? `<p class="meta">${escapeHtml(p.descripcion)}</p>` : ""}
        <div class="actions">
          <button onclick="sumarStock('${p.id}')">+ Stock</button>
          <button class="danger" onclick="eliminarProducto('${p.id}')">Eliminar</button>
        </div>
      </div>
    </article>
  `).join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function sumarStock(id) {
  const cantidad = Number(prompt("¿Cuántas unidades quieres agregar al stock?") || 0);
  if (!cantidad || cantidad < 0) return;
  productos = productos.map(p => p.id === id ? { ...p, stock: p.stock + cantidad } : p);
  save();
  renderAll();
}

function eliminarProducto(id) {
  if (!confirm("¿Eliminar este producto?")) return;
  productos = productos.filter(p => p.id !== id);
  save();
  renderAll();
}

function renderSelectVentas() {
  const select = document.getElementById("productoVenta");
  if (!select) return;

  if (!productos.length) {
    select.innerHTML = `<option value="">Primero carga un producto</option>`;
    return;
  }

  select.innerHTML = productos.map(p =>
    `<option value="${p.id}">${escapeHtml(p.nombre)} - Stock: ${p.stock}</option>`
  ).join("");
}

function registrarVenta(event) {
  event.preventDefault();

  const id = document.getElementById("productoVenta").value;
  const producto = productos.find(p => p.id === id);
  const cantidad = Number(document.getElementById("cantidadVenta").value || 1);

  if (!producto) return alert("Selecciona un producto");
  if (cantidad <= 0) return alert("Cantidad inválida");
  if (producto.stock < cantidad) {
    const ok = confirm("El stock es menor a la cantidad. ¿Registrar igual?");
    if (!ok) return;
  }

  const venta = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    productoId: producto.id,
    productoNombre: producto.nombre,
    cantidad,
    precioUnitario: producto.precio,
    costoUnitario: producto.costo || 0,
    total: producto.precio * cantidad,
    ganancia: (producto.precio - (producto.costo || 0)) * cantidad,
    cliente: document.getElementById("clienteVenta").value.trim(),
    pago: document.getElementById("pagoVenta").value,
    nota: document.getElementById("notaVenta").value.trim(),
    fecha: new Date().toISOString()
  };

  ventas.unshift(venta);
  productos = productos.map(p => p.id === id ? { ...p, stock: p.stock - cantidad } : p);

  save();
  event.target.reset();
  document.getElementById("cantidadVenta").value = 1;
  renderAll();
  alert("Venta registrada");
}

function renderVentas() {
  const cont = document.getElementById("ventasLista");
  const ult = document.getElementById("ultimasVentas");

  const html = ventas.map(v => {
    const fecha = new Date(v.fecha).toLocaleString("es-PY");
    return `
      <article class="sale-item">
        <strong>${escapeHtml(v.productoNombre)} x${v.cantidad} — ${money(v.total)}</strong>
        <small>${fecha} · ${escapeHtml(v.pago)} ${v.cliente ? "· Cliente: " + escapeHtml(v.cliente) : ""}</small>
        ${v.nota ? `<p class="meta">${escapeHtml(v.nota)}</p>` : ""}
      </article>
    `;
  }).join("");

  if (!ventas.length) {
    cont.className = "list empty";
    cont.textContent = "Todavía no hay ventas registradas.";
    ult.className = "list empty";
    ult.textContent = "Todavía no hay ventas registradas.";
  } else {
    cont.className = "list";
    cont.innerHTML = html;
    ult.className = "list";
    ult.innerHTML = ventas.slice(0, 5).map(v => `
      <article class="sale-item">
        <strong>${escapeHtml(v.productoNombre)} x${v.cantidad} — ${money(v.total)}</strong>
        <small>${new Date(v.fecha).toLocaleString("es-PY")} · ${escapeHtml(v.pago)}</small>
      </article>
    `).join("");
  }
}

function renderResumen() {
  const total = ventas.reduce((sum, v) => sum + Number(v.total || 0), 0);
  const ganancia = ventas.reduce((sum, v) => sum + Number(v.ganancia || 0), 0);

  document.getElementById("totalVendido").textContent = money(total);
  document.getElementById("ganancia").textContent = money(ganancia);
  document.getElementById("totalProductos").textContent = productos.length;
  document.getElementById("totalVentas").textContent = ventas.length;
}

function borrarVentas() {
  if (!confirm("¿Seguro que quieres borrar todo el historial de ventas?")) return;
  ventas = [];
  save();
  renderAll();
}

function cambiarPin() {
  const pin = document.getElementById("nuevoPin").value.trim();
  if (pin.length < 4) return alert("El PIN debe tener mínimo 4 números.");
  localStorage.setItem(KEY_PIN, pin);
  document.getElementById("nuevoPin").value = "";
  alert("PIN cambiado");
}

function exportarDatos() {
  const data = {
    productos,
    ventas,
    fecha: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "respaldo-comodas.json";
  a.click();

  URL.revokeObjectURL(url);
}

function importarDatos(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      productos = Array.isArray(data.productos) ? data.productos : [];
      ventas = Array.isArray(data.ventas) ? data.ventas : [];
      save();
      renderAll();
      alert("Datos importados correctamente");
    } catch {
      alert("Archivo inválido");
    }
  };
  reader.readAsText(file);
}

function borrarTodo() {
  if (!confirm("Esto borra productos y ventas. ¿Seguro?")) return;
  productos = [];
  ventas = [];
  localStorage.removeItem(KEY_PRODUCTS);
  localStorage.removeItem(KEY_SALES);
  renderAll();
}

function renderAll() {
  renderResumen();
  renderProductos();
  renderSelectVentas();
  renderVentas();
}

window.addEventListener("load", () => {
  if (sessionStorage.getItem("comodas_logged") === "yes") {
    document.getElementById("login").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    renderAll();
  }
});
