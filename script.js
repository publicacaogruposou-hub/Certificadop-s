/* Sou Pós · Formulário de Solicitação de Certificado
 * Máscaras, validação e envio para o webhook do n8n (endereço em config.js).
 */
(function () {
  'use strict';

  var MSG = {
    obrigatorio: 'Este campo é obrigatório.',
    cpf: 'Insira um CPF válido.',
    telefone: 'Insira um telefone válido.',
    ddd: 'Insira um DDD válido.',
    email: 'Insira um e-mail válido.',
    cep: 'Insira um CEP válido.',
    data: 'Insira uma data válida.',
    falhaEnvio: 'Não foi possível enviar sua solicitação. Verifique sua conexão e tente novamente.',
    emConfiguracao: 'Formulário em configuração. Tente novamente mais tarde.'
  };

  // Nome do campo no formulário  →  título da coluna na planilha (aba NOVAS SOLICITAÇÕES)
  var COLUNAS = [
    ['solicitacao', 'Data de Solicitação', 'data'],
    ['nome', 'Nome'],
    ['email', 'Email'],
    ['telefone', 'Telefone'],
    ['cpf', 'CPF'],
    ['rg', 'RG'],
    ['nascimento', 'Data de Nascimento', 'data'],
    ['cep', 'CEP'],
    ['endereco', 'Endereço'],
    ['curso', 'Curso de Pós Graduação'],
    ['tipo', 'Tipo de Solicitação de Certificado'],
    ['inicio', 'Data de Início do Curso', 'data'],
    ['conclusao', 'Data de Conclusão', 'data'],
    ['tcc', 'SOLICITAÇÃO DE TCC']
  ];

  var form = document.getElementById('form');
  var botao = document.getElementById('enviar');
  var alerta = document.getElementById('alerta');
  var telaForm = document.getElementById('tela-formulario');
  var modal = document.getElementById('modal-sucesso');

  /* ---------- utilidades ---------- */
  function digitos(v) { return (v || '').replace(/\D/g, ''); }

  function hojeISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var dia = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + dia;
  }

  function isoParaBR(iso) {
    var p = (iso || '').split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '';
  }

  /* ---------- máscaras ---------- */
  var mascaras = {
    cpf: function (v) {
      v = digitos(v).slice(0, 11);
      return v.replace(/(\d{3})(\d)/, '$1.$2')
              .replace(/(\d{3})(\d)/, '$1.$2')
              .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    },
    telefone: function (v) {
      v = digitos(v);
      if (v.length > 11 && v.indexOf('55') === 0) v = v.slice(2); // colou com +55
      v = v.slice(0, 11);
      if (v.length <= 2) return v.length ? '(' + v : '';
      if (v.length <= 6) return '(' + v.slice(0, 2) + ') ' + v.slice(2);
      if (v.length <= 10) return '(' + v.slice(0, 2) + ') ' + v.slice(2, 6) + '-' + v.slice(6);
      return '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
    },
    cep: function (v) {
      v = digitos(v).slice(0, 8);
      return v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v;
    }
  };

  Object.keys(mascaras).forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('input', function () {
      var antes = el.value;
      var depois = mascaras[id](antes);
      if (antes !== depois) el.value = depois;
    });
    // Backspace logo depois de ")", espaço, "." ou "-" apaga o número anterior
    // (sem isso a máscara recolocaria o símbolo e o apagar "travaria").
    el.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Backspace' || el.selectionStart !== el.selectionEnd) return;
      var pos = el.selectionStart;
      while (pos > 0 && /\D/.test(el.value[pos - 1])) pos--;
      if (pos !== el.selectionStart) el.setSelectionRange(pos, pos);
    });
  });

  // Telefone: ao clicar, mostra o exemplo do formato, como na ClickUp.
  var tel = document.getElementById('telefone');
  tel.addEventListener('focus', function () { tel.placeholder = '(11) 96123-4567'; });
  tel.addEventListener('blur', function () { tel.placeholder = 'Inserir telefone'; });

  // DDDs válidos no Brasil (Anatel)
  var DDDS = ('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 ' +
              '51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 ' +
              '91 92 93 94 95 96 97 98 99').split(' ');

  function telefoneValido(v) {
    var n = digitos(v);
    if (n.length !== 10 && n.length !== 11) return MSG.telefone;
    if (DDDS.indexOf(n.slice(0, 2)) === -1) return MSG.ddd;
    if (n.length === 11 && n[2] !== '9') return MSG.telefone; // celular começa com 9
    return true;
  }

  /* ---------- validadores de formato ---------- */
  function cpfValido(v) {
    var c = digitos(v);
    if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
    for (var t = 9; t < 11; t++) {
      var soma = 0;
      for (var i = 0; i < t; i++) soma += parseInt(c[i], 10) * (t + 1 - i);
      var dv = ((soma * 10) % 11) % 10;
      if (dv !== parseInt(c[t], 10)) return false;
    }
    return true;
  }

  var formatos = {
    cpf: function (v) { return cpfValido(v) || MSG.cpf; },
    telefone: telefoneValido,
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || MSG.email; },
    cep: function (v) { return digitos(v).length === 8 || MSG.cep; }
  };

  /* ---------- exibição de erros ---------- */
  function campoDe(el) { return el.closest('.campo'); }

  function mostrarErro(el, msg) {
    var campo = campoDe(el);
    var id = el.id + '-erro';
    var p = document.getElementById(id);
    if (!p) {
      p = document.createElement('p');
      p.className = 'erro-msg';
      p.id = id;
      campo.appendChild(p);
    }
    p.textContent = msg;
    campo.classList.add('com-erro');
    el.setAttribute('aria-invalid', 'true');
    var desc = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (desc.indexOf(id) === -1) desc.push(id);
    el.setAttribute('aria-describedby', desc.join(' '));
  }

  function limparErro(el) {
    var campo = campoDe(el);
    var id = el.id + '-erro';
    var p = document.getElementById(id);
    if (p) p.remove();
    campo.classList.remove('com-erro');
    el.removeAttribute('aria-invalid');
    var desc = (el.getAttribute('aria-describedby') || '').split(' ').filter(function (d) { return d && d !== id; });
    if (desc.length) el.setAttribute('aria-describedby', desc.join(' '));
    else el.removeAttribute('aria-describedby');
  }

  // Retorna true se ok; senão a mensagem de erro.
  function validar(el, aoEnviar) {
    var valor = el.value.trim();
    if (!valor) {
      if (el.required && aoEnviar) return MSG.obrigatorio;
      if (el.type === 'date' && el.validity.badInput) return MSG.data;
      return true;
    }
    if (el.type === 'date' && !el.checkValidity()) return MSG.data;
    var tipo = el.getAttribute('data-valida');
    if (tipo && formatos[tipo]) return formatos[tipo](valor);
    return true;
  }

  var campos = Array.prototype.slice.call(form.querySelectorAll('.grade input, .grade select'));

  campos.forEach(function (el) {
    // Formato é checado quando o aluno sai do campo (só se ele digitou algo).
    el.addEventListener('blur', function () {
      var r = validar(el, false);
      if (r === true) limparErro(el); else mostrarErro(el, r);
    });
    // Ao corrigir, o erro some assim que o valor fica válido.
    var aoMudar = function () {
      if (!campoDe(el).classList.contains('com-erro')) return;
      if (validar(el, true) === true) limparErro(el);
    };
    el.addEventListener('input', aoMudar);
    el.addEventListener('change', aoMudar);
  });

  /* ---------- datas: texto de exemplo enquanto vazias ---------- */
  var datas = Array.prototype.slice.call(document.querySelectorAll('.data'));
  function atualizarDatas() {
    datas.forEach(function (w) {
      var input = w.querySelector('input');
      w.classList.toggle('vazio', !input.value && !input.validity.badInput);
    });
  }
  datas.forEach(function (w) {
    var input = w.querySelector('input');
    input.addEventListener('input', atualizarDatas);
    input.addEventListener('change', atualizarDatas);
    input.addEventListener('blur', atualizarDatas);
    // abre o calendário ao clicar em qualquer parte do campo (onde suportado)
    input.addEventListener('click', function () {
      if (typeof input.showPicker === 'function') { try { input.showPicker(); } catch (e) {} }
    });
  });

  // Data de solicitação já vem com hoje (editável).
  document.getElementById('solicitacao').value = hojeISO();
  var max = hojeISO();
  ['nascimento', 'solicitacao'].forEach(function (id) { document.getElementById(id).max = max; });
  atualizarDatas();

  /* ---------- barra de progresso e ✓ nos campos ---------- */
  var barra = document.getElementById('progresso');
  var obrigatorios = campos.filter(function (el) { return el.required; });

  function atualizarProgresso() {
    var prontos = 0;
    obrigatorios.forEach(function (el) { if (el.value.trim() && validar(el, true) === true) prontos++; });
    var pct = obrigatorios.length ? Math.round(prontos / obrigatorios.length * 100) : 0;
    if (barra) {
      barra.style.width = pct + '%';
      barra.classList.toggle('completo', pct === 100);
    }
    // ✓ nos campos de texto preenchidos corretamente
    campos.forEach(function (el) {
      if (el.tagName !== 'INPUT' || el.type === 'date') return;
      var ok = !!el.value.trim() && validar(el, true) === true;
      campoDe(el).classList.toggle('valido', ok);
    });
  }
  form.addEventListener('input', atualizarProgresso);
  form.addEventListener('change', atualizarProgresso);
  atualizarProgresso();

  /* ---------- envio ---------- */
  function montarDados() {
    var dados = {};
    COLUNAS.forEach(function (c) {
      var el = document.getElementById(c[0]);
      var v = el.value.trim();
      dados[c[1]] = c[2] === 'data' ? isoParaBR(v) : v;
    });
    return dados;
  }

  function mostrarAlerta(msg) {
    alerta.textContent = msg;
    alerta.hidden = false;
    alerta.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function carregando(sim) {
    botao.disabled = sim;
    botao.classList.toggle('carregando', sim);
    botao.querySelector('.botao__texto').textContent = sim ? 'Enviando…' : 'Enviar';
  }

  // Depois do envio: limpa o formulário (evita reenviar o mesmo pedido)
  // e mostra a mensagem de sucesso em um modal.
  function limparFormulario() {
    form.reset();
    campos.forEach(limparErro);
    alerta.hidden = true;
    document.getElementById('solicitacao').value = hojeISO();
    // avisa as listas animadas (selecao.js) e os campos de data
    Array.prototype.forEach.call(form.querySelectorAll('select'), function (s) {
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    atualizarDatas();
    atualizarProgresso();
  }

  function fecharModal() {
    if (!modal.open || modal.classList.contains('saindo')) return;
    var fim = function () {
      modal.classList.remove('saindo');
      modal.close();
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fim(); return; }
    modal.classList.add('saindo');
    setTimeout(fim, 180);
  }

  modal.addEventListener('close', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    telaForm.querySelector('.titulo').focus({ preventScroll: true });
  });
  modal.addEventListener('cancel', function (ev) { ev.preventDefault(); fecharModal(); }); // tecla Esc
  modal.addEventListener('click', function (ev) { if (ev.target === modal) fecharModal(); }); // clique fora
  document.getElementById('modal-fechar').addEventListener('click', fecharModal);

  function mostrarSucesso() {
    limparFormulario();
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    document.getElementById('modal-fechar').focus();
  }

  function webhookConfigurado() {
    var url = (window.WEBHOOK_URL || '').trim();
    return /^https?:\/\//i.test(url) && url.indexOf('COLE_AQUI') === -1;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    alerta.hidden = true;

    // Checa todos os campos e leva o aluno ao primeiro erro.
    var primeiro = null;
    campos.forEach(function (el) {
      var r = validar(el, true);
      if (r === true) limparErro(el);
      else { mostrarErro(el, r); if (!primeiro) primeiro = el; }
    });
    if (primeiro) {
      campoDe(primeiro).scrollIntoView({ behavior: 'smooth', block: 'center' });
      primeiro.focus({ preventScroll: true });
      return;
    }

    // Robô preencheu o campo invisível: finge sucesso e não envia nada.
    if (document.getElementById('website').value) { mostrarSucesso(); return; }

    if (!webhookConfigurado()) { mostrarAlerta(MSG.emConfiguracao); return; }

    carregando(true);
    var controle = typeof AbortController === 'function' ? new AbortController() : null;
    var limite = setTimeout(function () { if (controle) controle.abort(); }, 20000);

    fetch(window.WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(montarDados()),
      signal: controle ? controle.signal : undefined
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        mostrarSucesso();
      })
      .catch(function () {
        mostrarAlerta(MSG.falhaEnvio); // nada do que foi digitado é apagado
      })
      .finally(function () {
        clearTimeout(limite);
        carregando(false);
      });
  });
})();
