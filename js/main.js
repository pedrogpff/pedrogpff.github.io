'use strict';
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, REDUZ ? 0 : ms));
const fmt = n => n.toLocaleString('pt-BR');

// roda start() só enquanto o elemento está na tela
function quandoVisivel(el, start, stop, margem = '0px') {
  if (!el) return;
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), {rootMargin: margem}).observe(el);
}

/* ---------- HERO: o dado corre pelas três trilhas e vira o nome ---------- */
function hero() {
  const cv = $('#particles'), sec = $('.hero');
  const ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) { document.documentElement.classList.add('no-canvas'); return; }
  let W = 0, H = 0, dpr = 1, P = [], lanes = [], box = [0, 0, 0, 0], t0 = 0, raf = 0, rodando = false;
  let pacotes = [], ondas = [], ultimoPacote = 0;
  const mouse = {x: -1e4, y: -1e4};
  const ROT = ['NF-e · XML', 'FOLHA · LETRA À MÃO', 'CLP · MODBUS TCP'];

  function alvos() {
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d', {willReadFrequently: true});
    const cel = W < 700;
    let fs = 200;
    o.font = `800 ${fs}px "Inter Tight"`;
    const larg = o.measureText('GONÇALVES').width;
    // o nome cabe entre o menu e o texto de baixo, em qualquer altura de tela
    const pe = $('.hero-foot .wrap');
    const topoPe = pe ? pe.getBoundingClientRect().top - cv.getBoundingClientRect().top - 16 : H * 0.7;
    const topo = 80, livre = Math.max(110, topoPe - 32 - topo);
    fs = Math.min(fs * (W * (cel ? 0.9 : 0.72)) / larg, livre / 1.9);
    o.font = `800 ${fs}px "Inter Tight"`;
    o.textAlign = 'center';
    o.fillStyle = '#fff';
    const lh = fs * 0.9, base = topo + (livre - 1.9 * fs) / 2 + fs * 0.76;
    o.fillText('PEDRO', W / 2, base);
    o.fillText('GONÇALVES', W / 2, base + lh);
    const d = o.getImageData(0, 0, W, H).data;
    let gap = cel ? 2 : 3, pts;
    do {
      pts = [];
      for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (d[(y * W + x) * 4 + 3] > 140) pts.push([x, y]);
      gap++;
    } while (pts.length > (cel ? 4500 : 9000));
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    box = [x0, y0, x1, y1];
    return pts;
  }

  function montar(primeira) {
    const r = cv.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pts = alvos();
    const h = box[3] - box[1];
    lanes = [box[1] + h * 0.18, box[1] + h * 0.5, box[1] + h * 0.82];
    for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const velhos = P;
    P = pts.map(([tx, ty], i) => {
      const v = velhos[i];
      const lane = i % 3;
      return {
        tx, ty, lane,
        x: v ? v.x : -Math.random() * W * 0.5, y: v ? v.y : lanes[lane] + (Math.random() - 0.5) * 10,
        vx: 0, vy: 0,
        atraso: primeira ? 0.15 + Math.random() * 1.3 + (tx / W) * 0.5 : 0,
        cor: Math.random() < 0.06 ? 1 : 0,
        s: Math.random() < 0.18 ? 2.2 : 1.6
      };
    });
    if (REDUZ) P.forEach(p => { p.x = p.tx; p.y = p.ty; });
  }

  function quadro(agora) {
    const t = (agora - t0) / 1000;
    ctx.clearRect(0, 0, W, H);

    // trilhas e rótulos
    const fim = box[0] - 18;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'bottom';
    lanes.forEach((y, i) => {
      ctx.strokeStyle = 'rgba(255,255,255,.07)';
      ctx.setLineDash([2, 6]);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(fim, y); ctx.stroke();
      ctx.setLineDash([]);
      if (W > 900) { ctx.fillStyle = 'rgba(163,161,154,.55)'; ctx.fillText(ROT[i], Math.max(20, W * 0.05), y - 8); }
    });

    // pacotes de dados correndo para o nome
    if (t > 2.5 && agora - ultimoPacote > 1600 && !REDUZ) {
      ultimoPacote = agora;
      pacotes.push({lane: (Math.random() * 3) | 0, x: -30, v: 5 + Math.random() * 4});
    }
    pacotes = pacotes.filter(k => {
      k.x += k.v;
      const y = lanes[k.lane];
      const g = ctx.createLinearGradient(k.x - 60, 0, k.x, 0);
      g.addColorStop(0, 'rgba(255,230,0,0)'); g.addColorStop(1, 'rgba(255,230,0,.9)');
      ctx.fillStyle = g; ctx.fillRect(k.x - 60, y - 1, 60, 2);
      ctx.fillStyle = '#ffe600'; ctx.fillRect(k.x - 2, y - 2, 4, 4);
      if (k.x >= box[0]) { ondas.push({x: box[0], y, t: agora}); return false; }
      return true;
    });
    ondas = ondas.filter(o => agora - o.t < 1400);

    // partículas
    const R = W < 700 ? 50 : 80, R2 = R * R;
    let paradas = 0;
    for (const p of P) {
      if (t < p.atraso) {
        p.x += 10 + p.lane;
        p.y = lanes[p.lane] + Math.sin((p.x + p.lane * 70) * 0.03) * 2.5;
        if (p.x > box[0] - 10) p.atraso = 0;
      } else {
        p.vx = (p.vx + (p.tx - p.x) * 0.055) * 0.8;
        p.vy = (p.vy + (p.ty - p.y) * 0.055) * 0.8;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2.2; p.vx += dx / d * f; p.vy += dy / d * f; }
        for (const o of ondas) {
          const r = (agora - o.t) * 0.55, ex = p.x - o.x, ey = p.y - o.y, d = Math.sqrt(ex * ex + ey * ey) || 1, q = Math.abs(d - r);
          if (q < 22) { const f = (1 - q / 22) * 1.3 * (1 - (agora - o.t) / 1400); p.vx += ex / d * f; p.vy += ey / d * f; }
        }
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) < 0.05) paradas++;
      }
    }
    ctx.fillStyle = '#f4f2ec';
    for (const p of P) if (!p.cor) ctx.fillRect(p.x, p.y, p.s, p.s);
    ctx.fillStyle = '#ffe600';
    for (const p of P) if (p.cor) ctx.fillRect(p.x, p.y, p.s + 0.4, p.s + 0.4);

    if (!sec.classList.contains('ready') && (t > 2.1 || paradas > P.length * 0.8)) sec.classList.add('ready');
    if (rodando && !REDUZ) raf = requestAnimationFrame(quadro);
  }

  const mover = (x, y) => { const r = cv.getBoundingClientRect(); mouse.x = x - r.left; mouse.y = y - r.top; };
  addEventListener('pointermove', e => mover(e.clientX, e.clientY), {passive: true});
  cv.addEventListener('touchmove', e => { const k = e.touches[0]; if (k) mover(k.clientX, k.clientY); }, {passive: true});
  addEventListener('touchend', () => { mouse.x = mouse.y = -1e4; });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });

  const iniciar = () => {
    document.documentElement.classList.add('canvas-on');
    montar(true);
    t0 = performance.now();
    if (REDUZ) { quadro(t0 + 5000); sec.classList.add('ready'); return; }
    let ultimaLarg = innerWidth;
    new ResizeObserver(() => {
      if (Math.abs(innerWidth - ultimaLarg) < 2 && Math.abs(cv.getBoundingClientRect().height - H) < 120) return; // barra do celular
      ultimaLarg = innerWidth; montar(false);
    }).observe(cv);
    quandoVisivel(sec, () => { if (!rodando) { rodando = true; raf = requestAnimationFrame(quadro); } }, () => { rodando = false; cancelAnimationFrame(raf); });
  };
  Promise.race([document.fonts.load('800 100px "Inter Tight"'), new Promise(r => setTimeout(r, 1500))]).then(iniciar);
}

/* ---------- manifesto que acende palavra por palavra ---------- */
function manifesto() {
  const el = $('.scrub');
  if (!el) return;
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.append(w); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.append(s);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) n.classList.add('w');
  });
  const ws = $$('.w', el);
  if (REDUZ) { ws.forEach(w => w.classList.add('on')); return; }
  const at = () => {
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.3)));
    const n = Math.round(p * ws.length * 1.08);
    ws.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', at, {passive: true}); at();
}

/* ---------- números que contam ---------- */
function contadores() {
  $$('[data-to]').forEach(el => {
    const alvo = +el.dataset.to, mais = el.hasAttribute('data-plus'), suf = el.dataset.suf || '';
    const pinta = v => { el.innerHTML = fmt(v) + (mais ? '<small>+</small>' : '') + (suf ? `<small>${suf}</small>` : ''); };
    if (REDUZ) return pinta(alvo);
    pinta(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1800;
      const passo = agora => {
        const k = Math.min(1, (agora - t0) / dur), e2 = 1 - Math.pow(2, -10 * k);
        pinta(Math.round(alvo * (k === 1 ? 1 : e2)));
        if (k < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    }, {threshold: 0.6});
    io.observe(el);
  });
}

/* ---------- 01 · conferência OC x NF-e (dados fictícios) ---------- */
function demoConferencia() {
  const root = $('#demo-conf');
  if (!root) return;
  const pre = $('pre', root), ul = $('ul', root), cont = $('[data-c]', root), msg = $('[data-m]', root), lnf = $('[data-nf]', root), loc = $('[data-oc]', root);
  const S = [
    {nf: '40218', oc: '31507', xml: [['xProd', 'BOBINA PET 600MM 17G'], ['qCom', '238.5000'], ['uCom', 'KG'], ['vUnCom', '19.5000'], ['pICMS', '18.00'], ['dVenc', '2027-01-03']],
     r: [['Descrição', 'Bobina PET 600 mm', 1], ['Quantidade', '238,5 kg', 1], ['Preço unitário', 'R$ 19,50', 1], ['ICMS', '18%', 1], ['Vencimento', '30 dias', 0, 'a OC pede 28 dias: 2 a mais']]},
    {nf: '7731', oc: '31522', xml: [['xProd', '6003 2Z C3 ROLAMENTO'], ['qCom', '10.0000'], ['uCom', 'PC'], ['vUnCom', '12.4000'], ['pIPI', '3.25'], ['dVenc', '2027-01-01']],
     r: [['Descrição', '6003 ZZC3 = 6003 2Z C3', 1], ['Quantidade', '10 pç', 1], ['Preço unitário', 'R$ 12,40', 1], ['IPI', '3,25%', 1], ['Vencimento', '28 dias', 1]]},
    {nf: '125904', oc: '31540', xml: [['xProd', 'AGUA MIN 510ML C/12'], ['qCom', '25.0000'], ['uCom', 'PC'], ['vUnCom', '19.9200'], ['pICMS', '12.00'], ['dVenc', '2026-12-31']],
     r: [['Descrição', 'Água mineral 510 ml', 1], ['Quantidade', '25 × 12 = 300 pç', 1], ['Preço unitário', 'R$ 19,92 ÷ 12 = 1,66', 1], ['ICMS', '12%', 0, 'a OC pede 18%'], ['Vencimento', '28 dias', 1]]}
  ];
  let total = 2300, rodada = 0, k = 0;
  async function ciclo(id) {
    while (id === rodada) {
      const s = S[k++ % S.length];
      lnf.textContent = `NF-e ${s.nf} chegou · XML`;
      loc.textContent = `Conferindo com a OC ${s.oc}`;
      pre.innerHTML = ''; ul.innerHTML = ''; msg.innerHTML = '&nbsp;'; msg.className = 'd1msg';
      const lis = s.r.map(([k2, v, ok, why]) => {
        const li = document.createElement('li');
        li.innerHTML = `<span class="k">${k2}</span><span class="v">${v}</span><span class="s">${ok ? '✓' : '×'}</span>${why ? `<span class="why">${why}</span>` : ''}`;
        li.style.opacity = '.35'; ul.append(li); return [li, ok];
      });
      for (const [tag, val] of s.xml) {
        pre.innerHTML += `<span class="t">&lt;${tag}&gt;</span><span class="v">${val}</span><span class="t">&lt;/${tag}&gt;</span>\n`;
        await sleep(120); if (id !== rodada) return;
      }
      await sleep(300);
      let erros = 0;
      for (const [li, ok] of lis) {
        li.style.opacity = '1'; li.classList.add(ok ? 'ok' : 'bad');
        if (!ok) erros++;
        total += 1 + ((Math.random() * 3) | 0); cont.textContent = fmt(total);
        await sleep(520); if (id !== rodada) return;
      }
      msg.className = 'd1msg ' + (erros ? 'bad' : 'ok');
      msg.textContent = erros ? '1 divergência: vai com a conta no comentário' : 'tudo confere: linha verde';
      if (REDUZ) return;
      await sleep(3200);
    }
  }
  quandoVisivel(root, () => ciclo(++rodada), () => rodada++, '-10% 0px');
}

/* ---------- 02 · romaneio com rede neural (dados fictícios) ---------- */
function demoRomaneio() {
  const root = $('#demo-rom');
  if (!root) return;
  const cod = $('[data-cod]', root), lote = $('[data-lote]', root), svg = $('svg', root);
  const o1 = $('[data-o1]', root), o2 = $('[data-o2]', root), bar = $('[data-bar]', root), o3 = $('[data-o3]', root), n = $('[data-n]', root);
  const camadas = [5, 7, 7, 5], xs = [18, 80, 142, 204], nos = [], arestas = [];
  const NS = 'http://www.w3.org/2000/svg';
  camadas.forEach((q, c) => {
    nos[c] = [];
    for (let i = 0; i < q; i++) nos[c].push([xs[c], 95 + (i - (q - 1) / 2) * 22]);
  });
  for (let c = 0; c < 3; c++) nos[c].forEach((a, i) => nos[c + 1].forEach((b, j) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
    svg.append(l); arestas.push({l, c, i, j});
  }));
  const circ = nos.map(col => col.map(([x, y]) => {
    const e = document.createElementNS(NS, 'circle');
    e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('r', 6); svg.append(e); return e;
  }));
  [['CNN', 49], ['CNN', 111], ['CTC', 173]].forEach(([tx, x]) => {
    const e = document.createElementNS(NS, 'text'); e.setAttribute('x', x); e.setAttribute('y', 186); e.setAttribute('text-anchor', 'middle'); e.textContent = tx; svg.append(e);
  });
  const S = [{c: '5134', l: '282/26', conf: 97}, {c: '4967', l: '301/26', conf: 95}, {c: '1422', l: '317/26', conf: 61}];
  const caixas = (el, txt) => { el.innerHTML = [...txt].map(ch => `<i><span style="transform:rotate(${(Math.random() * 10 - 5).toFixed(1)}deg)">${ch}</span></i>`).join(''); return $$('span', el); };
  let rodada = 0, k = 0, feitos = 186;
  async function ciclo(id) {
    while (id === rodada) {
      const s = S[k++ % S.length];
      o1.textContent = ''; o2.textContent = ''; o3.textContent = ''; o3.className = 'o3'; bar.style.width = '0'; bar.className = '';
      $$('.on', svg).forEach(e => e.classList.remove('on'));
      const letras = [...caixas(cod, s.c), ...caixas(lote, s.l)];
      for (const sp of letras) { sp.classList.add('on'); await sleep(170); if (id !== rodada) return; }
      await sleep(250);
      for (let rep = 0; rep < 2; rep++) for (let c = 0; c < 4; c++) {
        circ[c].forEach(e => e.classList.toggle('on', Math.random() < 0.45));
        if (c > 0) arestas.forEach(a => a.l.classList.toggle('on', a.c === c - 1 && circ[c - 1][a.i].classList.contains('on') && circ[c][a.j].classList.contains('on')));
        await sleep(190); if (id !== rodada) return;
      }
      const txt = `COD ${s.c}`;
      for (let i = 1; i <= txt.length; i++) { o1.textContent = txt.slice(0, i); await sleep(45); }
      o2.textContent = `Lote ${s.l}`;
      bar.style.width = s.conf + '%';
      if (s.conf < 80) bar.className = 'low';
      await sleep(700); if (id !== rodada) return;
      if (s.conf >= 80) { o3.className = 'o3 ok'; o3.textContent = `✓ ${s.conf}% de confiança · confere com o cadastro · lançado`; feitos++; n.textContent = `${feitos} romaneios`; }
      else { o3.className = 'o3 low'; o3.textContent = `! ${s.conf}% de confiança · a rede não chuta: marcado para conferir`; }
      if (REDUZ) return;
      await sleep(3000);
    }
  }
  quandoVisivel(root, () => ciclo(++rodada), () => rodada++, '-10% 0px');
}

/* ---------- 03 · rebobinadeira lida por Modbus (dados fictícios) ---------- */
function demoRebobinadeira() {
  const root = $('#demo-reb');
  if (!root) return;
  const cv = $('#d3c'), ctx = cv.getContext('2d'), log = $('.log', root);
  const gv = $('[data-v]', root), gd = $('[data-d]', root), gm = $('[data-m]', root), caixa = $('[data-g="v"]', root);
  let W = 0, H = 0, raf = 0, rodando = false, ang1 = 0, ang2 = 0, vel = 0, metros = 0, rr = 0.25, fase = 'parte', faseT = 0, ultLog = 0;
  const linhas = [];
  const tam = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  new ResizeObserver(tam).observe(cv); tam();

  function rolo(x, y, raio, ang, cor) {
    ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, raio, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
    for (let r2 = 14; r2 < raio; r2 += 3.5) { ctx.beginPath(); ctx.arc(x, y, r2, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#1c1c20'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a = ang + i * 2.094; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); ctx.stroke(); }
  }
  function escreve(txt) {
    linhas.push(txt); while (linhas.length > 4) linhas.shift();
    log.innerHTML = linhas.join('\n');
  }
  const hora = () => new Date().toLocaleTimeString('pt-BR');

  function quadro(agora) {
    const dt = 1 / 60;
    faseT += dt;
    const alvo = fase === 'roda' || fase === 'parte' ? 129 + Math.sin(agora / 900) * 2.5 + Math.sin(agora / 337) * 1.2 : 0;
    vel += (alvo - vel) * (fase === 'parte' ? 0.025 : 0.06);
    if (fase === 'parte' && faseT > 2.5) { fase = 'roda'; faseT = 0; }
    if (fase === 'roda') rr = Math.min(1, rr + dt * 0.055);
    if (fase === 'roda' && rr >= 1) { fase = 'para'; faseT = 0; escreve(`<span class="w">${hora()}  parada: troca de bobina</span>`); }
    if (fase === 'para' && faseT > 3) { fase = 'parte'; faseT = 0; rr = 0.25; metros = 0; escreve(`<span class="w">${hora()}  bobina nova · partindo</span>`); }
    metros += vel / 60 * dt * 6;

    const ru = 1.25 - rr;
    const R1 = Math.min(H * 0.38, W * 0.16), cy = H * 0.55;
    const x1 = W * 0.2, x2 = W * 0.8, rU = 16 + (R1 - 16) * ru, rR = 16 + (R1 - 16) * rr;
    const w = vel / 60 * 0.6;
    ang1 += w * 60 / Math.max(rU, 16) * dt * 6; ang2 += w * 60 / Math.max(rR, 16) * dt * 6;
    ctx.clearRect(0, 0, W, H);
    // estrutura
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x1, H); ctx.moveTo(x2, cy); ctx.lineTo(x2, H); ctx.stroke();
    // filme passando pelos roletes
    const rol = [[W * 0.4, H * 0.18], [W * 0.6, H * 0.18]];
    ctx.strokeStyle = 'rgba(236,235,229,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1, cy - rU); ctx.lineTo(rol[0][0], rol[0][1] - 6); ctx.lineTo(rol[1][0], rol[1][1] - 6); ctx.lineTo(x2, cy - rR); ctx.stroke();
    // marcas andando no filme
    ctx.fillStyle = 'rgba(255,230,0,.8)';
    const passo = (agora / 1000 * vel * 1.4) % 40;
    for (let s = passo; s < W * 0.2; s += 40) ctx.fillRect(rol[0][0] + s, rol[0][1] - 7, 6, 2);
    rol.forEach(([x, y]) => { ctx.fillStyle = '#26262b'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); });
    rolo(x1, cy, rU, ang1, '#3a3a40');
    rolo(x2, cy, rR, ang2, '#d9d6cc');
    ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(163,161,154,.7)'; ctx.textAlign = 'center';
    ctx.fillText('desbobinador', x1, H - 4); ctx.fillText('rebobinador', x2, H - 4);

    gv.textContent = Math.round(vel);
    gd.textContent = Math.round(70 + rr * 530);
    gm.textContent = fmt(Math.round(metros));
    caixa.className = vel > 20 ? 'run' : 'stop';
    if (agora - ultLog > 1100) {
      ultLog = agora;
      const regs = [['40012', `${Math.round(vel)} m/min`], ['40031', `Ø ${Math.round(70 + rr * 530)} mm`], ['40044', `${fmt(Math.round(metros))} m`]];
      const [r, v] = regs[(agora / 1100 | 0) % 3];
      escreve(`${hora()}  HR ${r} → <span class="v">${v}</span>   leitura`);
    }
    if (rodando && !REDUZ) raf = requestAnimationFrame(quadro);
  }
  if (REDUZ) { fase = 'roda'; vel = 129; rr = 0.7; metros = 3480; quadro(performance.now()); return; }
  quandoVisivel(root, () => { if (!rodando) { rodando = true; raf = requestAnimationFrame(quadro); } }, () => { rodando = false; cancelAnimationFrame(raf); }, '-10% 0px');
}

/* ---------- detalhes ---------- */
function detalhes() {
  const html = document.documentElement;
  // aparecer ao rolar
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); if (e.target.hasAttribute('data-play')) e.target.classList.add('play'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -10% 0px'});
  $$('.rv').forEach(el => io.observe(el));
  // comprimento dos traçados animados
  $$('.tool').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
  // linha do tempo e menu ativo
  const tl = $('.tl');
  const rolar = () => {
    if (tl) { const r = tl.getBoundingClientRect(); tl.style.setProperty('--fill', Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height)).toFixed(3)); }
  };
  addEventListener('scroll', rolar, {passive: true}); rolar();
  const links = $$('.nav .l');
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.hash === '#' + e.target.id)); }), {rootMargin: '-45% 0px -50% 0px'});
  links.forEach(a => { const s = $(a.hash); if (s) spy.observe(s); });
  // menu do celular
  const btn = $('.menu-btn');
  const menu = abrir => { html.classList.toggle('menu-open', abrir); btn.setAttribute('aria-expanded', String(abrir)); btn.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu'); };
  btn.addEventListener('click', () => menu(!html.classList.contains('menu-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  // clicar no e-mail também copia
  const mail = $('[data-copy]'), ok = $('.copied');
  mail && mail.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(mail.dataset.copy).then(() => { ok.classList.add('on'); setTimeout(() => ok.classList.remove('on'), 2400); }).catch(() => {}); });
}

hero();
manifesto();
contadores();
demoConferencia();
demoRomaneio();
demoRebobinadeira();
detalhes();
