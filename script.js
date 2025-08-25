const salida = document.getElementById("salida");
const botonGenerar = document.getElementById("generar");
const inputLimite = document.getElementById("limite");
const inputParrafo = document.getElementById("parrafo");
const inputPalabra = document.getElementById("palabra");

function crearWorker(fn) {
  const blob = new Blob(["onmessage = " + fn.toString()], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  return new Worker(url);
}

function workerPrimos(e) {
  const n = e.data;
  function criba(num) {
    const estimate = (num) => num < 6 ? 15 : Math.ceil(num * (Math.log(num) + Math.log(Math.log(num))) + 3);
    let limit = estimate(num), primes = [];
    while (primes.length < num) {
      const sieve = new Uint8Array(limit + 1);
      sieve[0] = 1; sieve[1] = 1;
      for (let p = 2; p * p <= limit; p++) {
        if (!sieve[p]) for (let k = p * p; k <= limit; k += p) sieve[k] = 1;
      }
      primes = [];
      for (let i = 2; i <= limit && primes.length < num; i++) if (!sieve[i]) primes.push(i);
      if (primes.length < num) limit = Math.ceil(limit * 1.5 + 10);
    }
    return primes;
  }
  postMessage(criba(n).join(", "));
}

function workerParrafo(e) {
  const texto = e.data;
  function normalizar(str) {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  const palabras = (texto.match(/\p{L}+/gu) || []).map(normalizar);
  const set = new Set();
  const unicas = [];
  for (const w of palabras) {
    if (!set.has(w)) {
      set.add(w);
      unicas.push(w);
    }
  }
  postMessage(unicas.join(" "));
}
function workerBusqueda(e) {
  const { lista, palabra } = e.data;
  function normalizar(str) {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  const sorted = [...lista].sort();
  const word = normalizar(palabra);
  let l = 0, r = sorted.length - 1;
  let found = false;
  while (l <= r) {
    const m = Math.floor((l + r) / 2);
    if (sorted[m] === word) { found = true; break; }
    if (sorted[m] < word) l = m + 1; else r = m - 1;
  }
  postMessage(found);
}

botonGenerar.addEventListener("click", () => {
  salida.textContent = "Procesando...\n";

  const numero = parseInt(inputLimite.value, 10);
  const texto = inputParrafo.value;
  const palabra = inputPalabra.value;
  const wPrimos = crearWorker(workerPrimos);
  wPrimos.onmessage = (e) => {
    salida.textContent += `Primos: ${e.data}\n`;
  };
  wPrimos.postMessage(numero);
  const wParrafo = crearWorker(workerParrafo);
  wParrafo.onmessage = (e) => {
    const listaPalabras = e.data.split(" ");
    salida.textContent += `Párrafo: ${e.data}\n`;
    const wBusqueda = crearWorker(workerBusqueda);
    wBusqueda.onmessage = (res) => {
      salida.textContent += `Palabra: ${(res.data ? "SI" : "NO")}`;
    };
    wBusqueda.postMessage({ lista: listaPalabras, palabra });
  };
  wParrafo.postMessage(texto);
});