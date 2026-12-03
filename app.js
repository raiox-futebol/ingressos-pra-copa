// Calculadora de ingressos – Copa do Mundo Feminina 2027 (Raio-X Futebol de Mulheres)
// Dados: data/jogos.json (calendário) e data/precos.json (preços por estádio, fase e categoria).

(function () {
  'use strict';

  const FASE = { grupos: 'Grupos', brasil: 'Grupos', oitavas: 'Oitavas', quartas: 'Quartas', semifinal: 'Semifinal', final: 'Final', terceiro: '3º lugar' };
  const DIA = { seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', 'sáb': 'Sáb', dom: 'Dom' };
  const ARENA_FASES = ['grupos', 'brasil', 'oitavas', 'quartas']; // pré-seleção do Passaporte Arena
  const SELECAO = ['M1', 'M18', 'M34'];                          // jogos do Brasil na fase de grupos
  const MODOS = [
    ['avulso', 'Ingressos avulsos'],
    ['arena', 'Simular Passaporte Arena'],
    ['selecao', 'Simular Passaporte Seleção']
  ];

  let ESTADIOS = [];   // de jogos.json
  let PRECOS = {};     // de precos.json
  let POSSIVEIS = [];  // possíveis jogos do Brasil
  const JOGO = {};     // código -> { jogo, estadio }

  // Estado: modo, jogos escolhidos [[código, categoria|null]] e estádio do Arena simulado
  const st = { modo: 'avulso', sel: [], arena: null };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const brl = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');

  function confronto(fase, x) {
    if (fase === 'brasil') return 'Brasil x Grupo ' + x;
    if (fase === 'grupos') return 'Grupo ' + x + ' x Grupo ' + x;
    const [a, b] = x.split('-');
    if (fase === 'oitavas') return a[0] + 'º Grupo ' + a[1] + ' x ' + b[0] + 'º Grupo ' + b[1];
    if (fase === 'terceiro') return 'Perd. M' + a + ' x Perd. M' + b;
    return 'Venc. M' + a + ' x Venc. M' + b;
  }

  const precosDe = (uf, fase) => (PRECOS[uf] && PRECOS[uf][fase]) || null;
  const entrada = (codigo) => st.sel.find((s) => s[0] === codigo);
  function precoDe(codigo, cat) {
    const j = JOGO[codigo];
    const p = j && precosDe(j.uf, j.fase);
    return p && cat ? p[cat - 1] : null;
  }
  const codigosArena = (uf) => ESTADIOS.find((e) => e.uf === uf).jogos.filter((j) => ARENA_FASES.includes(j.fase)).map((j) => j.codigo);
  // Mantém a categoria já escolhida quando um jogo entra por pré-seleção
  const comCategoria = (codigos) => codigos.map((c) => entrada(c) || [c, null]);

  // ---------- Ações ----------
  function definirCategoria(codigo, cat) {
    if (cat == null) st.sel = st.sel.filter((s) => s[0] !== codigo);
    else if (entrada(codigo)) st.sel = st.sel.map((s) => (s[0] === codigo ? [codigo, cat] : s));
    else st.sel = st.sel.concat([[codigo, cat]]);
    render();
  }

  function mudarModo(m) {
    st.sel = m === 'selecao' ? comCategoria(SELECAO) : [];
    st.modo = m;
    st.arena = null;
    render();
  }

  function escolherArena(uf) {
    const anteriores = st.arena ? codigosArena(st.arena) : [];
    const codigos = codigosArena(uf);
    const resto = st.sel.filter((x) => !anteriores.includes(x[0]) && !codigos.includes(x[0]));
    if (st.arena === uf) { st.sel = resto; st.arena = null; }
    else { st.sel = resto.concat(comCategoria(codigos)); st.arena = uf; }
    render();
  }

  // ---------- Render ----------
  function renderModos() {
    $('modes').innerHTML = MODOS.map(([m, l]) =>
      `<button type="button" class="pill" data-modo="${m}" aria-pressed="${st.modo === m}">${l}</button>`).join('');
    const arena = $('arena');
    arena.hidden = st.modo !== 'arena';
    $('arena-grid').innerHTML = ESTADIOS.map((e) =>
      `<button type="button" class="pill" data-arena="${e.uf}" aria-pressed="${st.arena === e.uf}"><span>${esc(e.nome_curto)}</span><span class="uf">${e.uf}</span></button>`).join('');
  }

  function renderResumo() {
    const itens = st.sel.map(([c, cat]) => ({ c, cat, v: precoDe(c, cat) })).filter((i) => i.v != null);
    const total = itens.reduce((a, i) => a + i.v, 0);
    const prefixo = st.modo === 'avulso' ? '' : 'Simulação · ';
    $('summary-head').textContent = prefixo + (itens.length ? itens.length + (itens.length === 1 ? ' jogo' : ' jogos') : 'Nenhum jogo escolhido ainda.');
    $('summary-list').innerHTML = itens.map((i) => {
      const e = JOGO[i.c];
      return `<li><span class="what"><b>${i.c}</b> · ${esc(e.cidade)} · Cat. ${i.cat}</span><span class="price">${brl(i.v)}</span>` +
        `<button type="button" class="remove" data-remove="${i.c}" aria-label="Remover ${i.c}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button></li>`;
    }).join('');
    $('total').textContent = brl(total);
    const semCat = st.sel.some(([, cat]) => !cat);
    const warn = $('warn');
    warn.hidden = !semCat;
    warn.textContent = semCat ? 'Escolha a categoria dos jogos marcados para ver o preço deles no total.' : '';
  }

  function renderJogo(e, j) {
    const p = precosDe(e.uf, j.fase);
    const ent = entrada(j.codigo);
    const cat = ent ? ent[1] : null;
    const v = p && cat ? p[cat - 1] : null;
    const tag = j.fase === 'brasil' ? '<span class="tag">Jogo do Brasil</span>'
      : POSSIVEIS.includes(j.codigo) ? '<span class="tag maybe">Possível jogo do Brasil</span>' : '';
    const info = `<div class="g-info${p ? '' : ' short'}"><div class="g-phase">${FASE[j.fase]}</div>` +
      (p ? `<div class="g-match">${esc(confronto(j.fase, j.confronto))}</div>` : '') + tag + '</div>';
    let direita;
    if (p) {
      const botoes = [null, 1, 2, 3].map((n) => {
        const on = n == null ? !ent : cat === n;
        const dis = n != null && p[n - 1] == null;
        return `<button type="button" class="cat ${n ? 'c' + n : 'none'}" data-jogo="${j.codigo}" data-cat="${n || ''}" aria-pressed="${on}" aria-label="${n ? 'Categoria ' + n : 'Sem seleção'}"${dis ? ' disabled' : ''}>${n || '/'}</button>`;
      }).join('');
      const preco = v != null ? `<span class="g-price">${brl(v)}</span>`
        : `<span class="g-price pending">${ent ? 'Escolha' : ''}</span>`;
      direita = `<div class="cats" role="group" aria-label="Categoria do ${j.codigo}">${botoes}</div>${preco}`;
    } else {
      direita = '<div class="no-price"><span><b>Preço não divulgado.</b> A FIFA ainda não informou o valor e o jogo não foi vendido.</span></div>';
    }
    return `<div class="game${ent ? ' on' : ''}"><div class="g-when"><b>${j.codigo}</b><span>${DIA[j.dia]}, ${j.data}</span></div>${info}${direita}</div>`;
  }

  function renderEstadios() {
    $('stadiums').innerHTML = ESTADIOS.map((e) => `
      <section class="card stadium" aria-label="${esc(e.cidade)}">
        <div class="games">
          <div class="games-head">
            <h2>${esc(e.cidade)} <small>${esc(e.estadio)}</small></h2>
            <span class="label h-cat">Categoria</span>
            <span class="label h-price">Inteira</span>
          </div>
          ${e.jogos.map((j) => renderJogo(e, j)).join('')}
        </div>
        <figure class="map">
          <span class="map-hint">Selecione uma categoria em cada jogo para ver o preço.</span>
          <img src="${esc(e.mapa)}" alt="Mapa de categorias do ${esc(e.estadio)}" loading="lazy">
        </figure>
      </section>`).join('');
  }

  function render() {
    renderModos();
    renderResumo();
    renderEstadios();
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.modo) return mudarModo(b.dataset.modo);
    if (b.dataset.arena) return escolherArena(b.dataset.arena);
    if (b.dataset.remove) return definirCategoria(b.dataset.remove, null);
    if (b.dataset.jogo) return definirCategoria(b.dataset.jogo, b.dataset.cat ? Number(b.dataset.cat) : null);
  });

  // ---------- Carregamento ----------
  Promise.all([fetch('data/jogos.json').then((r) => r.json()), fetch('data/precos.json').then((r) => r.json())])
    .then(([jogos, precos]) => {
      ESTADIOS = jogos.estadios;
      POSSIVEIS = jogos.possiveis_jogos_do_brasil || [];
      PRECOS = precos.precos;
      ESTADIOS.forEach((e) => e.jogos.forEach((j) => { JOGO[j.codigo] = { uf: e.uf, fase: j.fase, cidade: e.cidade }; }));
      render();
    })
    .catch(() => {
      $('stadiums').innerHTML = '<p class="loading">Não foi possível carregar os dados. Abra a página por um servidor (por exemplo, no Vercel) e não direto do arquivo.</p>';
    });
})();
