/* ===== Revisión de archivos ===== */
if (typeof LIBROS === "undefined" || typeof GENEROS === "undefined") {
  document.body.insertAdjacentHTML("afterbegin",
    '<p style="background:#fff3cd;color:#664d03;padding:16px;margin:0;font-family:sans-serif">' +
    '⚠️ Falta cargar <b>libros.js</b> o <b>generos.js</b>. Revisa que estén en la misma carpeta que index.html ' +
    'y que se llamen exactamente así (en minúsculas).</p>');
  throw new Error("Faltan libros.js o generos.js");
}
// descripciones.js es opcional: si falta, se usa un texto genérico
const DESC = (typeof DESCRIPCIONES !== "undefined") ? DESCRIPCIONES : {};

/* ===== Utilidades ===== */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const esc  = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const SIN_AUTOR = "Autor no registrado";
const WSP_DUENO = "573016566936";

/* ===== Datos ===== */
const libros = LIBROS.map(([t, a, q, n], i) => ({
  id: i,
  t,
  a: a.split(";").map(x => x.trim()),
  q,
  n: n || "",
  g: "",
  clave: ""
}));

/* ===== Géneros ===== */
const ICONOS = {
  "Novela y narrativa": "📖",
  "Cuentos y relatos": "📜",
  "Poesía y teatro": "🎭",
  "Infantil y juvenil": "🧸",
  "Biografía, memorias y crónica": "🧑‍🏫",
  "Ensayo, filosofía y crítica": "💭",
  "Historia, política y sociedad": "🏛️",
  "Economía, empresa y derecho": "💼",
  "Ciencias, psicología y tecnología": "🔬",
  "Educación, lengua y textos escolares": "🎒",
  "Diccionarios y enciclopedias": "📚",
  "Religión y espiritualidad": "🕊️",
  "Autoayuda y crecimiento personal": "🌱",
  "Arte y diseño": "🎨",
  "Revistas y publicaciones": "📰",
  "Por clasificar": "❓"
};

const generoDe = new Map();
Object.entries(GENEROS).forEach(([gen, titulos]) =>
  titulos.forEach(t => generoDe.set(t, gen)));

libros.forEach(l => {
  l.g = generoDe.get(l.t) || "Por clasificar";
  l.clave = norm(l.t + " " + l.n + " " + l.g);
});

const librosPorGenero = {};
libros.forEach(l => (librosPorGenero[l.g] = librosPorGenero[l.g] || []).push(l));

const autores = new Map();
libros.forEach(l => l.a.forEach(nombre => {
  if (nombre === SIN_AUTOR) return;
  if (!autores.has(nombre)) autores.set(nombre, []);
  autores.get(nombre).push(l);
}));
const listaAutores = [...autores.entries()]
  .map(([nombre, obras]) => ({ nombre, obras, clave: norm(nombre) }))
  .sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));

const totalEjemplares = libros.reduce((s, l) => s + l.q, 0);

/* ===== Descripciones ===== */
function descripcionDe(l) {
  if (DESC[l.t]) return DESC[l.t];
  const autor = l.a[0] === SIN_AUTOR ? "" : ` de ${l.a.join(", ")}`;
  return l.g === "Por clasificar"
    ? `Título${autor} registrado en nuestro inventario. Todavía no tenemos una reseña de este libro; pregúntanos por él.`
    : `Libro de ${l.g.toLowerCase()}${autor}. Todavía no tenemos una reseña de este título; pregúntanos por él.`;
}

/* ===== Plantillas ===== */
const etiquetaCantidad = q =>
  `<span class="cant ${q > 1 ? "varios" : ""}">${q > 1 ? `×${q} ejemplares` : "1 ejemplar"}</span>`;

const tarjetaLibro = l => `
  <article class="libro" data-id="${l.id}" tabindex="0" role="button" aria-label="Ver descripción de ${esc(l.t)}">
    <span class="genero ${l.g === "Por clasificar" ? "pendiente" : ""}">${esc(l.g)}</span>
    <h3>${esc(l.t)}</h3>
    <p class="autor">${esc(l.a.join(", "))}</p>
    ${l.n ? `<p class="nota">${esc(l.n)}</p>` : ""}
    <div class="pie-libro">
      ${etiquetaCantidad(l.q)}
      <span class="ver">Ver descripción →</span>
    </div>
  </article>`;

const tarjetaAutor = ({ nombre, obras }) => `
  <article class="autor-card">
    <h3>✍️ ${esc(nombre)} <span class="cant">${obras.length} obra${obras.length > 1 ? "s" : ""}</span></h3>
    <ul>
      ${obras.map(o => `<li class="clic" data-id="${o.id}" tabindex="0" role="button">${esc(o.t)}${o.q > 1 ? `<span class="cant varios">×${o.q}</span>` : ""}</li>`).join("")}
    </ul>
  </article>`;

/* ===== Ventana con la descripción ===== */
const modal = $("#modal");

function abrirLibro(id) {
  const l = libros[id];
  if (!l) return;
  $("#m-genero").textContent = l.g;
  $("#m-titulo").textContent = l.t;
  $("#m-autor").textContent = l.a.join(", ");
  $("#m-desc").textContent = descripcionDe(l);
  $("#m-nota").textContent = l.n;
  $("#m-nota").hidden = !l.n;
  $("#m-cant").textContent = l.q > 1 ? `Disponibles: ${l.q} ejemplares` : "Disponible: 1 ejemplar";
  $("#m-wsp").href = `https://wa.me/${WSP_DUENO}?text=` +
    encodeURIComponent(`Hola, quiero preguntar por el libro "${l.t}"`);
  modal.hidden = false;
  $(".modal-cerrar").focus();
}

function cerrarLibro() { modal.hidden = true; }

document.addEventListener("click", e => {
  if (e.target.closest("[data-cerrar]") || e.target === modal) return cerrarLibro();
  const c = e.target.closest("[data-id]");
  if (c) abrirLibro(Number(c.dataset.id));
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !modal.hidden) cerrarLibro();
  if (e.key === "Enter" && modal.hidden) {
    const c = e.target.closest && e.target.closest("[data-id]");
    if (c) abrirLibro(Number(c.dataset.id));
  }
});

/* ===== Navegación entre vistas ===== */
function mostrar(id) {
  if (!document.getElementById(id)) id = "inicio";
  $$(".vista").forEach(v => v.classList.toggle("activa", v.id === id));
  $$(".nav button").forEach(b => b.classList.toggle("activo", b.dataset.go === id));
  history.replaceState(null, "", "#" + id);
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (id === "buscador") $("#q").focus({ preventScroll: true });
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) mostrar(b.dataset.go);
});

/* ===== Vista: todos los libros ===== */
$("#resumen").textContent =
  `${libros.length} títulos registrados · ${totalEjemplares} ejemplares en total. Toca un libro para ver su descripción.`;
$("#lista-libros").innerHTML = libros.map(tarjetaLibro).join("");

/* ===== Vista: géneros ===== */
const panelGeneros  = $("#panel-generos");
const detalleGenero = $("#detalle-genero");

function dibujarGeneros() {
  detalleGenero.hidden = true;
  panelGeneros.hidden = false;
  panelGeneros.innerHTML = Object.keys(GENEROS).map((gen, i) => {
    const lista = librosPorGenero[gen] || [];
    const ejemplares = lista.reduce((s, l) => s + l.q, 0);
    return `
      <button class="tarjeta ${i % 2 ? "naranja" : "azul"}" data-genero="${esc(gen)}">
        <span class="icono">${ICONOS[gen] || "📘"}</span>
        <strong>${esc(gen)}</strong>
        <small>${lista.length} título${lista.length !== 1 ? "s" : ""} · ${ejemplares} ejemplares</small>
      </button>`;
  }).join("");
}

function abrirGenero(gen) {
  const lista = librosPorGenero[gen] || [];
  const ejemplares = lista.reduce((s, l) => s + l.q, 0);
  panelGeneros.hidden = true;
  detalleGenero.hidden = false;
  $("#titulo-genero").textContent = `${ICONOS[gen] || ""} ${gen}`;
  $("#resumen-genero").textContent =
    `${lista.length} títulos disponibles · ${ejemplares} ejemplares. Toca un libro para ver su descripción.`;
  $("#lista-genero").innerHTML = lista.map(tarjetaLibro).join("");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

panelGeneros.addEventListener("click", e => {
  const b = e.target.closest("[data-genero]");
  if (b) abrirGenero(b.dataset.genero);
});
$("#volver-generos").addEventListener("click", dibujarGeneros);
document.addEventListener("click", e => {
  if (e.target.closest('[data-go="generos"]')) dibujarGeneros();
});
dibujarGeneros();

/* ===== Vista: buscador ===== */
let modo = "titulo";
const q = $("#q");
const resultados = $("#resultados");
const info = $("#info-busqueda");

function buscar() {
  const texto = norm(q.value);

  if (!texto) {
    resultados.innerHTML = "";
    info.textContent = modo === "titulo"
      ? "Escribe parte del título para empezar."
      : "Escribe el nombre o apellido del autor para ver sus obras.";
    return;
  }

  if (modo === "titulo") {
    const hallados = libros.filter(l => l.clave.includes(texto));
    info.textContent = `${hallados.length} resultado${hallados.length !== 1 ? "s" : ""}`;
    resultados.innerHTML = hallados.length
      ? hallados.map(tarjetaLibro).join("")
      : `<p class="vacio">No encontramos ese título. Prueba con otra palabra.</p>`;
  } else {
    const hallados = listaAutores.filter(a => a.clave.includes(texto));
    info.textContent = `${hallados.length} autor${hallados.length !== 1 ? "es" : ""} encontrado${hallados.length !== 1 ? "s" : ""}`;
    resultados.innerHTML = hallados.length
      ? hallados.map(tarjetaAutor).join("")
      : `<p class="vacio">No encontramos ese autor. Prueba con el apellido.</p>`;
  }
}

$$(".tab").forEach(tab => tab.addEventListener("click", () => {
  modo = tab.dataset.modo;
  $$(".tab").forEach(t => t.classList.toggle("activa", t === tab));
  q.placeholder = modo === "titulo"
    ? "Escribe el título de un libro…"
    : "Escribe el nombre del autor…";
  buscar();
  q.focus();
}));

q.addEventListener("input", buscar);
buscar();

/* ===== Inicio ===== */
mostrar(location.hash.slice(1) || "inicio");