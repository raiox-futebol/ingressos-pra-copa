/* Monte sua Copa – lógica da página
   Dados: data/jogos.json (calendário) e data/precos.json (preços).
   Estado: modo (avulso | arena | selecao), jogos marcados [codigo, categoria|null] e estádio do Arena. */

(function () {
  'use strict';

  var FASE = { grupos: 'Grupos', brasil: 'Grupos', oitavas: 'Oitavas', quartas: 'Quartas', semifinal: 'Semifinal', final: 'Final', terceiro: '3º lugar' };
  var DIA = { seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', 'sáb': 'Sáb', dom: 'Dom' };
  var FASES_ARENA = ['grupos', 'brasil', 'oitavas', 'quartas'];
  var JOGOS_SELECAO = ['M1', 'M18', 'M34'];
  var MODOS = [['avulso', 'Ingressos avulsos'], ['arena', 'Simular Passaporte Arena'], ['selecao', 'Simular Passaporte Seleção']];
  var COLUNAS = [['grupos'], ['brasil'], ['oitavas'], ['quartas'], ['semifinal'], ['final', 'terceiro']];
  var COR = { 1: '#c78800', 2: '#ad0000', 3: '#006bd6' };

  var estadios = [], precos = {}, estimados = {}, notas = {}, possiveis = [], jogos = {};
  var st = { modo: 'avulso', sel: [], arena: null };

  function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function confronto(fase, x) {
    if (fase === 'brasil') return 'Brasil x Grupo ' + x;
    if (fase === 'grupos') return 'Grupo ' + x + ' x Grupo ' + x;
    var p = x.split('-'), a = p[0], b = p[1];
    if (fase === 'oitavas') return a[0] + 'º Grupo ' + a[1] + ' x ' + b[0] + 'º Grupo ' + b[1];
    if (fase === 'terceiro') return 'Perd. M' + a + ' x Perd. M' + b;
    return 'Venc. M' + a + ' x Venc. M' + b;
  }

  function precoDe(codigo, cat) {
    var j = jogos[codigo];
    var p = j && precos[j.uf] && precos[j.uf][j.fase];
    return p && cat ? p[cat - 1] : null;
  }
  function entrada(codigo) {
    for (var i = 0; i < st.sel.length; i++) if (st.sel[i][0] === codigo) return st.sel[i];
    return null;
  }
  function codigosArena(uf) {
    var e = estadios.filter(function (x) { return x.uf === uf; })[0];
    return e.jogos.filter(function (j) { return FASES_ARENA.indexOf(j.fase) >= 0; }).map(function (j) { return j.codigo; });
  }

  /* ---------- ações ---------- */

  function setCat(codigo, cat) {
    if (cat == null) st.sel = st.sel.filter(function (s) { return s[0] !== codigo; });
    else if (entrada(codigo)) st.sel = st.sel.map(function (s) { return s[0] === codigo ? [codigo, cat] : s; });
    else st.sel = st.sel.concat([[codigo, cat]]);
    render();
  }

  function setModo(m) {
    st.modo = m;
    st.arena = null;
    st.sel = m === 'selecao' ? JOGOS_SELECAO.map(function (c) { return entrada(c) || [c, null]; }) : [];
    render();
  }

  function setArena(uf) {
    var anteriores = st.arena ? codigosArena(st.arena) : [];
    var novos = codigosArena(uf);
    var resto = st.sel.filter(function (s) { return anteriores.indexOf(s[0]) < 0 && novos.indexOf(s[0]) < 0; });
    if (st.arena === uf) { st.arena = null; st.sel = resto; }
    else {
      st.arena = uf;
      st.sel = resto.concat(novos.map(function (c) { return entrada(c) || [c, null]; }));
    }
    render();
  }

  /* ---------- montagem fixa (uma vez) ---------- */

  function montarEstadios() {
    var html = estadios.map(function (e) {
      var linhas = e.jogos.map(function (j) {
        var p = precos[e.uf] && precos[e.uf][j.fase];
        // Rota do Brasil: escura nos jogos certos (fase de grupos), mais clara nos possíveis (mata-mata)
        var tag = j.fase === 'brasil' ? '<span class="tag br">Rota</span>'
          : (possiveis.indexOf(j.codigo) >= 0 ? '<span class="tag">Rota</span>' : '');
        var info = '<div class="game-info"><div class="game-phase ph-' + j.fase + '">' + FASE[j.fase] + '</div>' +
          (p ? '<div class="game-match">' + esc(confronto(j.fase, j.confronto)) + '</div>' : '') + tag + '</div>';
        var resto;
        if (p) {
          var botoes = [null, 1, 2, 3].map(function (n) {
            var dis = n != null && p[n - 1] == null;
            return '<button type="button" class="cat' + (n ? ' c' + n : '') + '" data-code="' + j.codigo + '" data-cat="' + (n || '') + '"' +
              (dis ? ' disabled' : '') + ' aria-label="' + (n ? 'Categoria ' + n : 'Sem seleção') + '">' + (n || '×') + '</button>';
          }).join('');
          resto = '<div class="cats" role="group" aria-label="Categoria do ' + j.codigo + '">' + botoes + '</div>' +
            '<span class="game-price" data-price="' + j.codigo + '"></span>';
        } else {
          resto = '<div class="no-price-box"><span><b>Preço não divulgado.</b> A FIFA ainda não informou o valor e o jogo não foi vendido.</span></div>';
        }
        return '<div class="game' + (p ? '' : ' no-price') + '" data-game="' + j.codigo + '">' +
          '<div class="game-sub"><b>' + j.codigo + '</b><span>' + DIA[j.dia] + ', ' + j.data + '</span></div>' + info + resto + '</div>';
      }).join('');
      return '<section class="card city"><div class="city-body"><div class="games">' +
        '<div class="games-head"><h2>' + esc(e.cidade) + ' <span>' + esc(e.estadio) + '</span></h2>' +
        '<span class="col-label col-cat">Categoria</span><span class="col-label col-price">Inteira</span></div>' +
        // no celular, o mapa fica recolhido acima da lista de jogos e abre ao tocar
        '<details class="map-mobile"><summary>Ver mapa do estádio</summary>' +
        '<img src="' + e.mapa + '" alt="Mapa de categorias do ' + esc(e.estadio) + '" loading="lazy"></details>' +
        linhas + '</div>' +
        '<figure class="map"><span>Selecione uma categoria em cada jogo para ver o preço.</span>' +
        '<img src="' + e.mapa + '" alt="Mapa de categorias do ' + esc(e.estadio) + '" loading="lazy"></figure>' +
        '</div></section>';
    }).join('');
    document.getElementById('cidades').innerHTML = html;
  }

  function icone(tipo, tam) {
    if (tipo === 'red') return '<svg role="img" aria-label="sem preço" viewBox="0 0 16 16" class="ic ic-' + tam + '"><circle cx="8" cy="8" r="8" fill="#c81e1e"/><path d="M8 3.6V9" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="12" r="1.2" fill="#ffffff"/></svg>';
    return '<svg role="img" aria-label="valor estimado" viewBox="0 0 16 16" class="ic ic-' + tam + '"><circle cx="8" cy="8" r="8" fill="#f5b700"/><path d="M8 3.6V9" stroke="#1f2933" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="12" r="1.2" fill="#1f2933"/></svg>';
  }

  function montarTabelaFases() {
    var html = estadios.map(function (e) {
      var tds = COLUNAS.map(function (fases) {
        var temJogo = e.jogos.some(function (j) { return fases.indexOf(j.fase) >= 0; });
        if (!temJogo) return '<td class="none">—</td>';
        var fase = fases[0], p = precos[e.uf] && precos[e.uf][fase];
        if (!p) return '<td><span class="chip-gray"><b>Preço não divulgado</b></span></td>';
        var est = (estimados[e.uf] && estimados[e.uf][fase]) || [];
        var vals = [3, 2, 1].map(function (n) {
          var v = p[n - 1];
          var base = '<span class="v"><i class="sq c' + n + '"></i>' + (v == null ? icone('red', 16) : v) + '</span>';
          return (v != null && est.indexOf(n) >= 0) ? '<span class="v-est">' + base + icone('yel', 12) + '</span>' : base;
        }).join('');
        var nota = (notas[e.uf] && notas[e.uf][fase]) ? '<span class="cell-note">' + esc(notas[e.uf][fase]) + '</span>' : '';
        return '<td>' + nota + '<span class="vals">' + vals + '</span></td>';
      }).join('');
      return '<tr><th scope="row"><b>' + esc(e.cidade) + '</b><br><span>' + esc(e.estadio) + '</span></th>' + tds + '</tr>';
    }).join('');
    document.getElementById('phases-body').innerHTML = html;
  }

  /* ---------- atualização (a cada clique) ---------- */

  function render() {
    // modos
    document.getElementById('modes').innerHTML = MODOS.map(function (m) {
      return '<button type="button" class="pill' + (st.modo === m[0] ? ' on' : '') + '" data-mode="' + m[0] + '" aria-pressed="' + (st.modo === m[0]) + '">' + m[1] + '</button>';
    }).join('');

    // estádios do Arena
    var arena = document.getElementById('arena');
    arena.hidden = st.modo !== 'arena';
    document.getElementById('arena-opts').innerHTML = estadios.map(function (e) {
      var on = st.arena === e.uf;
      return '<button type="button" class="pill' + (on ? ' on' : '') + '" data-arena="' + e.uf + '" aria-pressed="' + on + '"><span>' + esc(e.nome_curto) + '</span><span class="uf">' + e.uf + '</span></button>';
    }).join('');

    // linhas dos jogos
    Object.keys(jogos).forEach(function (codigo) {
      var row = document.querySelector('[data-game="' + codigo + '"]');
      if (!row) return;
      var en = entrada(codigo), cat = en ? en[1] : null;
      row.classList.toggle('sel', !!en);
      row.querySelectorAll('.cat').forEach(function (b) {
        var n = b.getAttribute('data-cat') ? Number(b.getAttribute('data-cat')) : null;
        var on = n == null ? !en : cat === n;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
      });
      var pr = row.querySelector('.game-price');
      if (pr) {
        var v = precoDe(codigo, cat);
        pr.textContent = v != null ? brl(v) : (en ? 'Escolha' : '');
        pr.classList.toggle('val', v != null);
      }
    });

    // resumo
    var itens = st.sel.map(function (s) { return { codigo: s[0], cat: s[1], v: precoDe(s[0], s[1]) }; })
      .filter(function (x) { return x.v != null; });
    var total = itens.reduce(function (a, x) { return a + x.v; }, 0);
    var n = itens.length;
    document.getElementById('summary-head').textContent = (st.modo === 'avulso' ? '' : 'Simulação · ') +
      (n ? n + (n === 1 ? ' jogo' : ' jogos') : 'Nenhum jogo escolhido ainda.');
    document.getElementById('summary-list').innerHTML = itens.map(function (x) {
      return '<li><span class="where"><b>' + x.codigo + '</b> · ' + esc(jogos[x.codigo].cidade) + ' · Cat. ' + x.cat + '</span>' +
        '<span class="price">' + brl(x.v) + '</span>' +
        '<button type="button" class="remove" data-remove="' + x.codigo + '" aria-label="Remover ' + x.codigo + '">' +
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button></li>';
    }).join('');
    document.getElementById('total').textContent = brl(total);
    // barra fixa do celular (o CSS só a mostra em telas estreitas)
    document.getElementById('mobile-bar').hidden = n === 0;
    document.body.classList.toggle('has-bar', n > 0);
    document.getElementById('mb-count').textContent = n + (n === 1 ? ' jogo' : ' jogos');
    document.getElementById('mb-total').textContent = brl(total);
    var warn = document.getElementById('warn');
    var semCat = st.sel.some(function (s) { return !s[1]; });
    warn.hidden = !semCat;
    warn.textContent = semCat ? 'Escolha a categoria dos jogos marcados para ver o preço deles no total.' : '';
  }

  /* ---------- cliques ---------- */

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-mode')) setModo(b.getAttribute('data-mode'));
    else if (b.hasAttribute('data-arena')) setArena(b.getAttribute('data-arena'));
    else if (b.hasAttribute('data-remove')) {
      var c = b.getAttribute('data-remove');
      st.sel = st.sel.filter(function (s) { return s[0] !== c; });
      render();
    } else if (b.hasAttribute('data-code')) {
      var cat = b.getAttribute('data-cat');
      setCat(b.getAttribute('data-code'), cat ? Number(cat) : null);
    }
  });

  /* ---------- início ---------- */

  Promise.all([
    fetch('data/jogos.json').then(function (r) { return r.json(); }),
    fetch('data/precos.json').then(function (r) { return r.json(); })
  ]).then(function (res) {
    estadios = res[0].estadios;
    possiveis = res[0].possiveis_jogos_do_brasil || [];
    precos = res[1].precos;
    estimados = res[1].estimados || {};
    notas = res[1].notas || {};
    estadios.forEach(function (e) {
      e.jogos.forEach(function (j) { jogos[j.codigo] = { uf: e.uf, cidade: e.cidade, fase: j.fase }; });
    });
    montarEstadios();
    montarTabelaFases();
    render();
  }).catch(function () {
    document.getElementById('cidades').innerHTML = '<p class="loading">Não foi possível carregar os jogos. Recarregue a página.</p>';
  });
})();
