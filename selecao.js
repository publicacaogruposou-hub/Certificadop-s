/* Sou Pós · Listas de seleção com animação em pilha
 *
 * Troca a lista nativa (<select>) por uma lista própria em que as opções
 * saem empilhadas embaixo do campo e se abrem com efeito de mola.
 * O <select> original continua na página, escondido: ele guarda o valor,
 * participa da validação e do envio, como antes.
 *
 * A animação usa a biblioteca Motion (MIT, motion.dev). Se ela não carregar,
 * a lista abre e fecha do mesmo jeito, só que sem animação.
 */
const MOTION_URL = 'https://cdn.jsdelivr.net/npm/motion@15.0.2/+esm';

let animate = null;
import(MOTION_URL).then((m) => { animate = m.animate; }).catch(() => {});

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
const MOLA = { type: 'spring', stiffness: 520, damping: 34, mass: 0.9 };
const DESLOCAMENTO_PILHA = 7;   // px entre os cartões empilhados
const ENCOLHE_PILHA = 0.045;    // quanto cada cartão de trás diminui
const VISIVEIS_NA_PILHA = 3;

const CHECK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

let contador = 0;
let abertaAgora = null;

function animar() { return animate && !reduzirMovimento.matches; }

/* Posição de cada cartão quando está "na pilha" (fechado). */
function estadoPilha(cartoes) {
  const topo = cartoes[0].offsetTop;
  return cartoes.map((c, i) => ({
    y: -(c.offsetTop - topo) + i * DESLOCAMENTO_PILHA,
    scale: 1 - i * ENCOLHE_PILHA,
    opacity: i < VISIVEIS_NA_PILHA ? 1 : 0,
  }));
}

/* O painel de fundo acompanha: começa do tamanho da pilha e cresce com os cartões. */
function recortePilha(lista, cartoes) {
  const visiveis = Math.min(cartoes.length, VISIVEIS_NA_PILHA);
  const alturaPilha = cartoes[0].offsetTop * 2 + cartoes[0].offsetHeight + (visiveis - 1) * DESLOCAMENTO_PILHA;
  const sobra = Math.max(0, lista.offsetHeight - alturaPilha);
  return `inset(0px 0px ${sobra}px 0px round 18px)`;
}
const RECORTE_ABERTO = 'inset(0px 0px 0px 0px round 18px)';

function aplicar(c, s) {
  c.style.transform = `translateY(${s.y}px) scale(${s.scale})`;
  c.style.opacity = String(s.opacity);
}

function melhorar(select) {
  const id = select.id;
  const rotulo = document.querySelector(`label[for="${id}"]`);
  const campo = select.closest('.campo');
  const n = ++contador;

  const caixa = document.createElement('div');
  caixa.className = 'selecao';

  const gatilho = document.createElement('button');
  gatilho.type = 'button';
  gatilho.className = 'selecao__gatilho';
  gatilho.id = `${id}-gatilho`;
  gatilho.setAttribute('role', 'combobox');
  gatilho.setAttribute('aria-haspopup', 'listbox');
  gatilho.setAttribute('aria-expanded', 'false');
  gatilho.setAttribute('aria-controls', `${id}-lista`);
  if (rotulo) {
    rotulo.id = rotulo.id || `${id}-rotulo`;
    rotulo.setAttribute('for', gatilho.id);
    gatilho.setAttribute('aria-labelledby', `${rotulo.id} ${gatilho.id}`);
  }
  const texto = document.createElement('span');
  texto.className = 'selecao__texto';
  gatilho.appendChild(texto);

  const lista = document.createElement('ul');
  lista.className = 'selecao__lista';
  lista.id = `${id}-lista`;
  lista.setAttribute('role', 'listbox');
  if (rotulo) lista.setAttribute('aria-labelledby', rotulo.id);
  lista.hidden = true;

  const opcoes = Array.from(select.options).filter((o) => !o.disabled);
  const cartoes = opcoes.map((o, i) => {
    const li = document.createElement('li');
    li.className = 'selecao__opcao';
    li.id = `sel${n}-op${i}`;
    li.setAttribute('role', 'option');
    li.dataset.valor = o.value;
    li.innerHTML = `<span class="selecao__opcao-texto"></span>${CHECK_SVG}`;
    li.firstChild.textContent = o.textContent;
    li.style.zIndex = String(opcoes.length - i);
    lista.appendChild(li);
    return li;
  });

  // O <select> fica escondido, mas continua sendo o "dono" do valor.
  select.classList.add('selecao__nativo');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  select.parentNode.insertBefore(caixa, select);
  caixa.append(gatilho, lista, select);

  let ativo = -1;
  let aberta = false;
  let animacoes = [];

  function pararAnimacoes() { animacoes.forEach((a) => a.stop && a.stop()); animacoes = []; }

  function atualizarTexto() {
    const sel = select.selectedOptions[0];
    const vazio = !select.value;
    texto.textContent = vazio ? (select.options[0] ? select.options[0].textContent : '') : sel.textContent;
    gatilho.classList.toggle('vazio', vazio);
    cartoes.forEach((c) => c.setAttribute('aria-selected', String(c.dataset.valor === select.value)));
  }

  function marcarAtivo(i) {
    ativo = i;
    cartoes.forEach((c, k) => c.classList.toggle('ativo', k === i));
    if (i >= 0) gatilho.setAttribute('aria-activedescendant', cartoes[i].id);
    else gatilho.removeAttribute('aria-activedescendant');
  }

  function abrir() {
    if (aberta) return;
    if (abertaAgora && abertaAgora !== fechar) abertaAgora();
    aberta = true;
    abertaAgora = fechar;
    caixa.classList.add('aberta');
    gatilho.setAttribute('aria-expanded', 'true');
    lista.hidden = false;
    const idx = cartoes.findIndex((c) => c.dataset.valor === select.value);
    marcarAtivo(idx >= 0 ? idx : 0);
    pararAnimacoes();

    if (animar()) {
      const pilha = estadoPilha(cartoes);
      const recorte = recortePilha(lista, cartoes);
      cartoes.forEach((c, i) => aplicar(c, { ...pilha[i], opacity: 0 }));
      lista.style.clipPath = recorte;
      lista.style.opacity = '0';
      // 1) a pilha surge embaixo do campo; 2) os cartões se espalham com mola
      const ESPERA = 0.13; // tempo da pilha aparecer antes de se abrir
      animacoes = [];
      cartoes.forEach((c, i) => {
        // 1) a pilha surge embaixo do campo
        animacoes.push(animate(c, { opacity: [0, pilha[i].opacity] }, { duration: 0.12, delay: i * 0.015 }));
        // 2) os cartões se espalham com mola
        animacoes.push(animate(c,
          { y: [pilha[i].y, 0], scale: [pilha[i].scale, 1], opacity: 1 },
          { ...MOLA, delay: ESPERA + i * 0.03, opacity: { duration: 0.15, delay: ESPERA + i * 0.03 } }
        ));
      });
      animacoes.push(animate(lista, { opacity: [0, 1] }, { duration: 0.12 }));
      animacoes.push(animate(lista, { clipPath: [recorte, RECORTE_ABERTO] },
        { duration: 0.42, delay: ESPERA, ease: [0.22, 1, 0.36, 1] }));
    } else {
      cartoes.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; });
      lista.style.clipPath = '';
      lista.style.opacity = '';
    }
    // garante que a lista aberta apareça inteira na tela
    requestAnimationFrame(() => {
      const r = lista.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 12) {
        window.scrollBy({ top: r.bottom - window.innerHeight + 24, behavior: reduzirMovimento.matches ? 'auto' : 'smooth' });
      }
    });
  }

  function fechar(devolverFoco) {
    if (!aberta) return;
    aberta = false;
    if (abertaAgora === fechar) abertaAgora = null;
    caixa.classList.remove('aberta');
    gatilho.setAttribute('aria-expanded', 'false');
    marcarAtivo(-1);
    pararAnimacoes();
    if (devolverFoco) gatilho.focus();

    if (animar()) {
      const pilha = estadoPilha(cartoes);
      // os cartões voltam para a pilha e somem
      animacoes = cartoes.map((c, i) => animate(c,
        { y: pilha[i].y - 4, scale: pilha[i].scale * 0.97, opacity: 0 },
        { ...MOLA, stiffness: 600, delay: (cartoes.length - 1 - i) * 0.02, opacity: { duration: 0.16, delay: 0.12 } }
      ));
      animacoes.push(animate(lista,
        { clipPath: recortePilha(lista, cartoes), opacity: 0 },
        { duration: 0.3, ease: [0.4, 0, 0.2, 1], opacity: { duration: 0.16, delay: 0.14 } }
      ));
      Promise.all(animacoes.map((a) => a.finished || a)).then(() => { if (!aberta) lista.hidden = true; });
    } else {
      lista.hidden = true;
    }
  }

  function escolher(i) {
    const valor = cartoes[i].dataset.valor;
    if (select.value !== valor) {
      select.value = valor;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    atualizarTexto();
    fechar(true);
  }

  gatilho.addEventListener('click', () => (aberta ? fechar(true) : abrir()));

  gatilho.addEventListener('keydown', (ev) => {
    const ultimo = cartoes.length - 1;
    switch (ev.key) {
      case 'ArrowDown':
        ev.preventDefault();
        if (!aberta) abrir(); else marcarAtivo(Math.min(ativo + 1, ultimo));
        break;
      case 'ArrowUp':
        ev.preventDefault();
        if (!aberta) abrir(); else marcarAtivo(Math.max(ativo - 1, 0));
        break;
      case 'Home': if (aberta) { ev.preventDefault(); marcarAtivo(0); } break;
      case 'End': if (aberta) { ev.preventDefault(); marcarAtivo(ultimo); } break;
      case 'Enter':
      case ' ':
        ev.preventDefault();
        if (aberta && ativo >= 0) escolher(ativo); else abrir();
        break;
      case 'Escape':
        if (aberta) { ev.preventDefault(); fechar(true); }
        break;
      case 'Tab':
        if (aberta) fechar(false);
        break;
    }
  });

  cartoes.forEach((c, i) => {
    c.addEventListener('mousedown', (ev) => ev.preventDefault()); // não tira o foco do campo
    c.addEventListener('click', () => escolher(i));
    c.addEventListener('mousemove', () => { if (ativo !== i) marcarAtivo(i); });
  });

  document.addEventListener('pointerdown', (ev) => { if (aberta && !caixa.contains(ev.target)) fechar(false); });

  // Validação (script.js) marca o <select>: repassa para o campo visível.
  select.addEventListener('focus', () => gatilho.focus());
  new MutationObserver(() => {
    const inv = select.getAttribute('aria-invalid');
    if (inv) gatilho.setAttribute('aria-invalid', inv); else gatilho.removeAttribute('aria-invalid');
    const desc = select.getAttribute('aria-describedby');
    if (desc) gatilho.setAttribute('aria-describedby', desc); else gatilho.removeAttribute('aria-describedby');
  }).observe(select, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby'] });

  select.addEventListener('change', atualizarTexto);
  atualizarTexto();
  if (campo) campo.classList.add('campo--selecao');
}

document.querySelectorAll('#form select').forEach(melhorar);
