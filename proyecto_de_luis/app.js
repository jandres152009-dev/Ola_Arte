const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const esc  = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const SIN_AUTOR = "Autor no registrado";

const libros = LIBROS.map(([t, a, q, n]) => ({
  t,
  a: a.split(";").map(x => x.trim()),
  q,
  n: n || "",
  clave: norm(t + " " + (n || ""))
}));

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

const etiquetaCantidad = q =>
  `<span class="cant ${q > 1 ? "varios" : ""}">${q > 1 ? `×${q} ejemplares` : "1 ejemplar"}</span>`;

const tarjetaLibro = l => `
  <article class="libro">
    <h3>${esc(l.t)}</h3>
    <p class="autor">${esc(l.a.join(", "))}</p>
    ${l.n ? `<p class="nota">${esc(l.n)}</p>` : ""}
    ${etiquetaCantidad(l.q)}
  </article>`;

const tarjetaAutor = ({ nombre, obras }) => `
  <article class="autor-card">
    <h3>✍️ ${esc(nombre)} <span class="cant">${obras.length} obra${obras.length > 1 ? "s" : ""}</span></h3>
    <ul>
      ${obras.map(o => `<li>${esc(o.t)}${o.q > 1 ? `<span class="cant varios">×${o.q}</span>` : ""}</li>`).join("")}
    </ul>
  </article>`;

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

$("#resumen").textContent =
  `${libros.length} títulos registrados · ${totalEjemplares} ejemplares en total`;
$("#lista-libros").innerHTML = libros.map(tarjetaLibro).join("");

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

mostrar(location.hash.slice(1) || "inicio");