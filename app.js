//Cambio total del formato por que claude escribe muy bien pero no se entiende nada lol
//Fecha 25 de Diciembre 2026
{
    const $ = s => document.querySelector(s);

    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));

    const pad = n => String(n).padStart(2, '0');
    const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

    const parse = k => {
        const [y, m, d] = k.split('-').map(Number);
        return new Date(y, m - 1, d);
    };

    const today = () => key(new Date());
    const uid = () => Math.random().toString(36).slice(2, 9);
    const clone = o => JSON.parse(JSON.stringify(o));
    const fmt = n => (Math.round(n * 100) / 100).toString();

    const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const DOWL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

    const dow = d => (d.getDay() + 6) % 7;

    const nice = k => {
        const d = parse(k);
        return DOWL[dow(d)] + ' ' + d.getDate() + ' ' + MES[d.getMonth()];
    };

    const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    const PLATES = [
        'var(--red)',
        'var(--blue)',
        'var(--yel)',
        'var(--ok)'
    ];

    const LS = 'gymlog-v1';

    let S = {
        routines: {},
        days: {},
        prefs: {
            goal: 3,
            rest: 90
        }
    };

    try {
        const j = JSON.parse(localStorage.getItem(LS));

        if (j) {
            S.routines = j.routines || {};
            S.days = j.days || {};
            S.prefs = {
                ...S.prefs,
                ...j.prefs
            };
        }
    } catch (e) {}

    const TABS = {
        hoy: 'Hoy',
        racha: 'Racha',
        rutinas: 'Rutinas',
        progreso: 'Progreso'
    };

    let tab = 'hoy',
        editing = null,
        selEx = null;

    const saveLocal = () => {
        try {
            localStorage.setItem(LS, JSON.stringify(S));
        } catch (e) {
            toast('No se pudo guardar: almacenamiento lleno o bloqueado');
        }
    };

    const touch = () => saveLocal();

    try {
        navigator.storage && navigator.storage.persist && navigator.storage.persist();
    } catch (e) {}

    const doneSets = d => (d?.ex || []).reduce(
        (a, e) => a + e.sets.filter(s => s.done).length,
        0
    );

    function status(k) {
        const d = S.days[k];

        if (!d) return 0;
        if (d.status === 'none') return 0;
        if (d.status === 'rest') return 'rest';
        if (d.status === 'gym' || doneSets(d) > 0) return 'gym';

        return 0;
    }

    function level(k) {
        const st = status(k);

        if (st === 'rest') return 'r';
        if (!st) return '';

        const n = doneSets(S.days[k]);

        return n >= 19 ? 'l4' :
            n >= 11 ? 'l3' :
            n >= 6 ? 'l2' :
            n >= 1 ? 'l1' : 'l2';
    }

    function streaks() {
        const t = new Date();
        let d = new Date(t);

        if (!status(key(d))) {
            d.setDate(d.getDate() - 1);
        }

        let cur = 0;

        while (status(key(d))) {
            cur++;
            d.setDate(d.getDate() - 1);
        }

        const ks = Object.keys(S.days)
            .filter(k => status(k))
            .sort();

        let best = 0;

        if (ks.length) {
            let x = parse(ks[0]), run = 0;

            while (x <= t) {
                if (status(key(x))) {
                    run++;
                    best = Math.max(best, run);
                } else {
                    run = 0;
                }

                x.setDate(x.getDate() + 1);
            }
        }

        const monday = new Date(t);
        monday.setDate(t.getDate() - dow(t));

        const wk = m => {
            let n = 0;

            for (let i = 0; i < 7; i++) {
                const z = new Date(m);
                z.setDate(m.getDate() + i);

                if (status(key(z)) === 'gym') n++;
            }

            return n;
        };

        const thisW = wk(monday);
        let weeks = thisW >= S.prefs.goal ? 1 : 0;

        const m = new Date(monday);

        for (let i = 0; i < 200; i++) {
            m.setDate(m.getDate() - 7);

            if (wk(m) >= S.prefs.goal) {
                weeks++;
            } else {
                break;
            }
        }

        const mon = t.getFullYear() + '-' + pad(t.getMonth() + 1);

        const month = Object.keys(S.days)
            .filter(k => k.startsWith(mon) && status(k) === 'gym')
            .length;

        return {
            cur,
            best,
            weeks,
            thisW,
            month,
            total: Object.keys(S.days).filter(k => status(k) === 'gym').length
        };
    }

    const norm = s => String(s || '').trim().toLowerCase();

    function lastFor(name, before) {
        for (const k of Object.keys(S.days).filter(k => k < before).sort().reverse()) {
            const e = (S.days[k].ex || []).find(
                x => norm(x.name) === norm(name) && x.sets.some(s => s.done)
            );

            if (e) return {
                k,
                sets: e.sets.filter(s => s.done)
            };
        }

        return null;
    }

    function history() {
        const m = {};

        for (const k of Object.keys(S.days).sort()) {
            for (const e of S.days[k].ex || []) {
                const ds = e.sets.filter(s => s.done);

                if (!ds.length) continue;

                const top = ds.reduce(
                    (a, s) => (+s.w > +a.w || (+s.w === +a.w && +s.r > +a.r)) ? s : a,
                    ds[0]
                );

                const n = norm(e.name);

                (m[n] = m[n] || {
                    name: e.name.trim(),
                    s: []
                }).s.push({
                    k,
                    w: +top.w || 0,
                    r: +top.r || 0,
                    vol: ds.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0),
                    n: ds.length
                });
            }
        }

        return Object.values(m).sort(
            (a, b) => b.s.at(-1).k.localeCompare(a.s.at(-1).k)
        );
    }

    function vHoy() {
        const k = today(),
            d = S.days[k],
            dw = dow(new Date());

        let h = `<h1>${esc(nice(k))}</h1>`;

        if (!d || (!d.ex?.length && d.status !== 'rest')) {
            const rs = Object.values(S.routines).sort((a, b) =>
                (b.days.includes(dw)) - (a.days.includes(dw)) ||
                a.name.localeCompare(b.name)
            );

            h += `<p class="sub">¿Qué toca hoy?</p>`;

            if (!rs.length) {
                h += `<div class="card empty">Aún no tienes rutinas.<br><br><button class="btn p" data-a="go" data-t="rutinas">Crear mi rutina</button></div>`;
            }

            h += rs.map((r, i) =>
                `<button class="pick ${r.days.includes(dw) ? 'hl' : ''}" data-a="start" data-r="${esc(r.id)}">
                    <span class="disc" style="--c:${PLATES[i % 4]}">${r.ex.length}</span>
                    <span class="sp">
                        <b>${esc(r.name)}</b>
                        <small>${r.days.includes(dw) ? 'Toca hoy · ' : ''}${r.ex.map(e => esc(e.name)).slice(0, 3).join(', ')}${r.ex.length > 3 ? '…' : ''}</small>
                    </span>
                </button>`
            ).join('');

            h += `<div class="row" style="margin-top:6px">
                <button class="btn sp" data-a="start" data-r="">Entreno libre</button>
                <button class="btn sp" data-a="rest">Hoy descanso</button>
            </div>`;

            if (status(k) === 'gym') {
                h += `<p class="sub" style="margin-top:12px">Hoy ya está marcado como día de gym.</p>`;
            }

            return h;
        }

        if (d.status === 'rest' && !d.ex?.length) {
            return h + `<div class="card empty">
                <div class="big" style="font-size:34px;color:var(--ink)">Día de descanso</div>
                Tu racha sigue viva. Recupera bien.<br><br>
                <button class="btn" data-a="unrest">Mejor sí entreno</button>
            </div>`;
        }

        const tot = d.ex.reduce((a, e) => a + e.sets.length, 0),
            dn = doneSets(d),
            vol = d.ex.reduce(
                (a, e) => a + e.sets.filter(s => s.done).reduce(
                    (b, s) => b + (+s.w || 0) * (+s.r || 0),
                    0
                ),
                0
            );

        h += `<p class="sub" style="margin:0">${esc(d.rname || 'Entreno libre')}</p>
            <div class="prog">
                <i style="width:${tot ? dn / tot * 100 : 0}%"></i>
            </div>
            <div class="row" style="font-size:14px;color:var(--mut);margin-bottom:12px">
                <span>
                    <b class="num" style="font-size:18px;color:var(--ink)">${dn}/${tot}</b> series
                </span>
                <span class="sp"></span>
                <span>
                    <b class="num" style="font-size:18px;color:var(--ink)">${fmt(vol)}</b> kg movidos
                </span>
            </div>`;

        h += d.ex.map((e, ei) => {
            const last = lastFor(e.name, k),
                ok = e.sets.length && e.sets.every(s => s.done);

            return `<div class="card ex ${ok ? 'done' : ''}">
                <div class="exh">
                    <b class="sp">${esc(e.name)}</b>
                    ${e.target ? `<span class="tag">${esc(e.target)}</span>` : ''}
                </div>

                <div class="last">
                    ${last
                        ? `Última vez (${esc(nice(last.k).split(' ').slice(1).join(' '))}): ${last.sets.map(s => esc(fmt(+s.w || 0)) + '×' + esc(s.r)).join(', ')}`
                        : 'Primera vez con este ejercicio'}
                </div>

                <div class="sets">
                    <div class="sh">
                        <span></span>
                        <span>kg</span>
                        <span>reps</span>
                        <span></span>
                    </div>

                    ${e.sets.map((s, si) => `
                        <div class="set ${s.done ? 'ok' : ''}">
                            <span class="n">${si + 1}</span>

                            <div class="stp">
                                <button data-a="w-" data-e="${ei}" data-s="${si}" aria-label="Menos peso">−</button>
                                <input data-f="w" data-e="${ei}" data-s="${si}" inputmode="decimal" value="${esc(s.w)}" aria-label="Peso serie ${si + 1}">
                                <button data-a="w+" data-e="${ei}" data-s="${si}" aria-label="Más peso">+</button>
                            </div>

                            <div class="stp">
                                <button data-a="r-" data-e="${ei}" data-s="${si}" aria-label="Menos reps">−</button>
                                <input data-f="r" data-e="${ei}" data-s="${si}" inputmode="numeric" value="${esc(s.r)}" aria-label="Reps serie ${si + 1}">
                                <button data-a="r+" data-e="${ei}" data-s="${si}" aria-label="Más reps">+</button>
                            </div>

                            <button class="chk" data-a="done" data-e="${ei}" data-s="${si}" aria-label="Marcar serie ${si + 1}">${CHECK}</button>
                        </div>
                    `).join('')}
                </div>

                <div class="exf">
                    <button class="ghost" data-a="addset" data-e="${ei}">+ Serie</button>
                    <button class="ghost" data-a="delset" data-e="${ei}">− Serie</button>
                    <button class="ghost" data-a="delex" data-e="${ei}">Quitar</button>
                </div>
            </div>`;
        }).join('');

        h += `<div class="card">
            <div class="row">
                <input class="t sp" id="newex" placeholder="Agregar ejercicio…" enterkeyhint="done">
                <button class="btn p" data-a="addex">Agregar</button>
            </div>
        </div>

        <div class="card">
            <textarea id="note" placeholder="Notas del día (cómo te sentiste, molestias…)">${esc(d.note || '')}</textarea>
        </div>

        <button class="ghost" data-a="reset">Cambiar rutina de hoy</button>
        <button class="ghost" data-a="undoex">Deshacer</button>`;
        

        return h;
    }

    function heatmap() {
        const t = new Date(),
            W = window.innerWidth < 420 ? 20 : 26,
            start = new Date(t);

        start.setDate(t.getDate() - dow(t) - (W - 1) * 7);

        let cells = '',
            pm = start.getMonth(),
            lw = -9;

        for (let w = 0; w < W; w++) {
            const m0 = new Date(start);
            m0.setDate(start.getDate() + w * 7);

            const lab = m0.getMonth() !== pm && w < W - 1 && w - lw >= 3;

            if (lab) lw = w;

            cells += `<span class="hm">${lab ? MES[m0.getMonth()] : ''}</span>`;
            pm = m0.getMonth();

            for (let i = 0; i < 7; i++) {
                const z = new Date(m0);
                z.setDate(m0.getDate() + i);

                const k = key(z);

                cells += z > t
                    ? `<span class="hc fu"></span>`
                    : `<button class="hc ${level(k)} ${k === today() ? 'td' : ''}" data-a="day" data-k="${k}" aria-label="${esc(nice(k))}"></button>`;
            }
        }

        return `<div class="heat">
            <div class="hd">
                ${DOW.map((x, i) => `<span>${i % 2 ? '' : x}</span>`).join('')}
            </div>
            <div class="hg">${cells}</div>
        </div>

        <div class="leg">
            Menos
            <span class="hc"></span>
            <span class="hc l1"></span>
            <span class="hc l2"></span>
            <span class="hc l3"></span>
            <span class="hc l4"></span>
            Más
            <span class="sp"></span>
            <span class="hc r"></span>
            Descanso
        </div>`;
    }

    function vRacha() {
        const s = streaks();

        return `<h1>Tu racha</h1>
            <p class="sub">Toca un día para marcarlo. Los descansos marcados no rompen la racha.</p>

            <div class="stats">
                <div class="stat hero">
                    <span class="big">${s.cur}</span>
                    <span>
                        <b style="font-size:20px">${s.cur === 1 ? 'día' : 'días'} seguidos</b>
                        <small>Mejor racha: ${s.best} · Total de días de gym: ${s.total}</small>
                    </span>
                </div>

                <div class="stat">
                    <span class="big">${s.thisW}<span style="font-size:24px;color:var(--mut)">/${S.prefs.goal}</span></span>
                    <small>Esta semana</small>
                </div>

                <div class="stat">
                    <span class="big">${s.weeks}</span>
                    <small>${s.weeks === 1 ? 'Semana' : 'Semanas'} seguidas cumpliendo meta</small>
                </div>
            </div>

            <div class="card">${heatmap()}</div>

            <h2>Ajustes</h2>

            <div class="card">
                <div class="set-row" style="border:0">
                    <span class="sp">Meta: días por semana</span>
                    <span class="mini">
                        <button data-a="g-">−</button>
                        <b>${S.prefs.goal}</b>
                        <button data-a="g+">+</button>
                    </span>
                </div>

                <div class="set-row">
                    <span class="sp">Descanso entre series</span>
                    <span class="mini">
                        <button data-a="rs-">−</button>
                        <b>${S.prefs.rest}s</b>
                        <button data-a="rs+">+</button>
                    </span>
                </div>

                <div class="set-row">
                    <span class="sp">Respaldo de tus datos</span>
                    <button class="btn sm" data-a="export">Descargar</button>
                    <button class="btn sm" data-a="import">Restaurar</button>
                </div>
            </div>`;
    }

    function vRutinas() {
        if (editing) return vEditor();

        const rs = Object.values(S.routines).sort(
            (a, b) => a.name.localeCompare(b.name)
        );

        let h = `<h1>Rutinas</h1>
            <p class="sub">Crea tus rutinas y asígnales días. En "Hoy" te aparece la que toca.</p>`;

        if (!rs.length) {
            h += `<div class="card empty">
                No hay rutinas todavía.<br><br>
                <button class="btn" data-a="tpl">Usar plantilla Push / Pull / Pierna</button>
            </div>`;
        }

        h += rs.map((r, i) =>
            `<button class="pick" data-a="edit" data-r="${esc(r.id)}">
                <span class="disc" style="--c:${PLATES[i % 4]}">${r.ex.length}</span>
                <span class="sp">
                    <b>${esc(r.name)}</b>
                    <span class="chips" style="margin:4px 0">
                        ${r.days.length
                            ? r.days.slice().sort().map(x => `<span class="dch">${DOW[x]}</span>`).join('')
                            : '<small>Sin día fijo</small>'}
                    </span>
                    <small>${r.ex.map(e => esc(e.name)).join(' · ')}</small>
                </span>
            </button>`
        ).join('');

        return h + `<button class="btn p w" data-a="new" style="margin-top:6px">+ Nueva rutina</button>`;
    }

    function vEditor() {
        const r = editing;

        return `<div class="row">
                <button class="ghost" data-a="cancel">‹ Volver</button>
            </div>

            <h1>${S.routines[r.id] ? 'Editar rutina' : 'Nueva rutina'}</h1>

            <div class="card">
                <input class="t" data-rf="name" value="${esc(r.name)}" placeholder="Nombre (ej. Pecho y tríceps)" style="font-size:19px;font-weight:600;margin-bottom:10px">

                <div style="font-size:14px;color:var(--mut);margin-bottom:6px">Días que toca</div>

                <div class="chips">
                    ${DOW.map((x, i) =>
                        `<button class="chip ${r.days.includes(i) ? 'on' : ''}" data-a="dtog" data-i="${i}">${x}</button>`
                    ).join('')}
                </div>
            </div>

            <div class="card">
                <b>Ejercicios</b>

                ${r.ex.map((e, i) =>
                    `<div class="ed">
                        <div class="row">
                            <input class="t sp" data-xf="name" data-i="${i}" value="${esc(e.name)}" placeholder="Ejercicio">
                            <button class="btn sm" data-a="up" data-i="${i}" aria-label="Subir">↑</button>
                            <button class="btn sm" data-a="xdel" data-i="${i}" aria-label="Eliminar">✕</button>
                        </div>

                        <div class="g">
                            <label>Series
                                <input class="t" data-xf="sets" data-i="${i}" inputmode="numeric" value="${esc(e.sets)}">
                            </label>

                            <label>Reps
                                <input class="t" data-xf="reps" data-i="${i}" inputmode="numeric" value="${esc(e.reps)}">
                            </label>

                            <label>Peso inicial kg
                                <input class="t" data-xf="w" data-i="${i}" inputmode="decimal" value="${esc(e.w)}">
                            </label>
                        </div>
                    </div>`
                ).join('')}

                <button class="btn w" data-a="xadd" style="margin-top:10px">+ Agregar ejercicio</button>
            </div>

            <button class="btn p w" data-a="save">Guardar rutina</button>

            ${S.routines[r.id]
                ? `<button class="ghost" data-a="rdel" style="margin-top:10px;color:var(--red)">Eliminar rutina</button>`
                : ''}`;
    }

    function vProgreso() {
        const H = history();

        let h = `<h1>Progreso</h1>
            <p class="sub">Tu mejor serie de cada sesión. Toca un ejercicio para ver su gráfica.</p>`;

        if (!H.length) {
            return h + `<div class="card empty">Cuando marques series aparecerán aquí tus récords y avances.</div>`;
        }

        return h + `<div class="card" style="padding-top:2px">
            ${H.map(x => {
                const pr = Math.max(...x.s.map(s => s.w)),
                    l = x.s.at(-1),
                    o = norm(x.name) === selEx;

                return `<button class="pr" data-a="sel" data-n="${esc(norm(x.name))}">
                    <span class="sp">
                        <b>${esc(x.name)}</b>
                        <small>${x.s.length} ${x.s.length === 1 ? 'sesión' : 'sesiones'} · última ${esc(fmt(l.w))}×${l.r}</small>
                    </span>

                    <span style="text-align:right">
                        <span class="num">${esc(fmt(pr))} kg</span>
                        <small style="display:block">récord</small>
                    </span>
                </button>

                ${o
                    ? `<div class="fig" id="fig"><svg></svg></div>
                       <div class="hist">
                            ${x.s.slice(-8).reverse().map(s =>
                                `<div>
                                    <span>${esc(nice(s.k))}</span>
                                    <span class="num">${esc(fmt(s.w))} kg × ${s.r}</span>
                                </div>`
                            ).join('')}
                       </div>`
                    : ''}`;
            }).join('')}
        </div>`;
    }

    let ro = null;

    function chart() {
        const f = $('#fig');

        if (ro) {
            ro.disconnect();
            ro = null;
        }

        if (!f) return;

        const x = history().find(h => norm(h.name) === selEx);

        if (!x) return;

        const svg = f.querySelector('svg');

        const draw = () => {
            const W = f.clientWidth,
                Hh = f.clientHeight,
                p = {
                    l: 34,
                    r: 10,
                    t: 12,
                    b: 22
                },
                pts = x.s.slice(-20);

            const ws = pts.map(s => s.w),
                mn = Math.min(...ws),
                mx = Math.max(...ws),
                lo = mn === mx ? mn - 5 : mn - (mx - mn) * .15,
                hi = mn === mx ? mx + 5 : mx + (mx - mn) * .15;

            const X = i => p.l + (
                pts.length < 2
                    ? (W - p.l - p.r) / 2
                    : i * (W - p.l - p.r) / (pts.length - 1)
            );

            const Y = v => p.t + (1 - (v - lo) / (hi - lo || 1)) * (Hh - p.t - p.b);

            const line = pts.map((s, i) =>
                `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(s.w).toFixed(1)}`
            ).join('');

            const ticks = [lo, (lo + hi) / 2, hi].map(v =>
                `<line x1="${p.l}" x2="${W - p.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>
                <text x="${p.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${Math.round(v)}</text>`
            ).join('');

            const d0 = parse(pts[0].k),
                d1 = parse(pts.at(-1).k);

            svg.innerHTML = ticks +
                `<path d="${line}" fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round"/>` +
                pts.map((s, i) =>
                    `<circle cx="${X(i)}" cy="${Y(s.w)}" r="4" fill="var(--card)" stroke="var(--red)" stroke-width="2.5"/>`
                ).join('') +
                `<text x="${p.l}" y="${Hh - 4}" font-size="11" fill="var(--mut)">${d0.getDate()} ${MES[d0.getMonth()]}</text>
                <text x="${W - p.r}" y="${Hh - 4}" text-anchor="end" font-size="11" fill="var(--mut)">${d1.getDate()} ${MES[d1.getMonth()]}</text>`;
        };

        ro = new ResizeObserver(draw);
        ro.observe(f);
    }

    const ICON = {
        hoy: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
        racha: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5 1 1.5 2 2 2.5 2C12 7 12 5 12 3z"/>',
        rutinas: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
        progreso: '<path d="M4 19l5-6 4 3 7-9"/><path d="M15 7h5v5"/>'
    };

    const NC = {
        hoy: 'var(--red)',
        racha: 'var(--ok)',
        rutinas: 'var(--blue)',
        progreso: 'var(--yel)'
    };

    function render(soft) {
        const fe = document.activeElement;

        if (soft === true && fe && $('#app').contains(fe) && /INPUT|TEXTAREA/.test(fe.tagName)) {
            return;
        }

        $('#app').innerHTML = ({
            hoy: vHoy,
            racha: vRacha,
            rutinas: vRutinas,
            progreso: vProgreso
        }[tab])() +
            `<p class="cloud">Tus datos se guardan en este teléfono. Descarga un respaldo de vez en cuando (Racha › Ajustes).</p>`;

        $('#nav').innerHTML = Object.entries(TABS).map(([k, v]) =>
            `<a href="#${k}" class="${k === tab ? 'on' : ''}" style="--c:${NC[k]}">
                <span class="dot"></span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>
                ${v}
            </a>`
        ).join('');

        if (tab === 'progreso') chart();
    }

    function route() {
        const h = location.hash.slice(1);

        tab = TABS[h] ? h : 'hoy';

        if (tab !== 'rutinas') editing = null;

        render();
        scrollTo(0, 0);
    }

    addEventListener('hashchange', route);

    let tt;

    function toast(m) {
        const t = $('#toast');

        t.textContent = m;
        t.style.display = 'block';

        clearTimeout(tt);

        tt = setTimeout(() => t.style.display = 'none', 2600);
    }

    function ask(msg, ok = 'Sí') {
        return new Promise(res => {
            $('#sheet').innerHTML = `<p style="font-size:18px;margin:0 0 16px">${esc(msg)}</p>
                <div class="row">
                    <button class="btn sp" id="no">Cancelar</button>
                    <button class="btn p sp" id="yes">${esc(ok)}</button>
                </div>`;

            $('#modal').classList.add('on');

            const done = v => {
                $('#modal').classList.remove('on');
                res(v);
            };

            $('#yes').onclick = () => done(true);
            $('#no').onclick = () => done(false);
        });
    }

    $('#modal').addEventListener('click', e => {
        if (e.target.id === 'modal') {
            $('#modal').classList.remove('on');
            render();
        }
    });

    function daySheet(k) {
        const d = S.days[k],
            st = status(k);

        $('#sheet').innerHTML = `<h2 style="margin-top:0">${esc(nice(k))}</h2>

            <div class="row" style="margin-bottom:12px">
                <button class="btn sp ${st === 'gym' ? 'ok' : ''}" data-a="mark" data-k="${k}" data-v="gym">Fui al gym</button>
                <button class="btn sp ${st === 'rest' ? 'p' : ''}" data-a="mark" data-k="${k}" data-v="rest">Descanso</button>
                <button class="btn sp ${!st ? 'p' : ''}" data-a="mark" data-k="${k}" data-v="none">Nada</button>
            </div>

            ${d?.ex?.length
                ? `<div class="hist">
                    ${esc(d.rname || 'Entreno libre')}
                    ${d.ex.map(e =>
                        `<div>
                            <span>${esc(e.name)}</span>
                            <span class="num">${e.sets.filter(s => s.done).map(s => esc(fmt(+s.w || 0)) + '×' + esc(s.r)).join(', ') || '—'}</span>
                        </div>`
                    ).join('')}
                </div>`
                : ''}

            ${d?.note ? `<p class="sub" style="margin-top:10px">${esc(d.note)}</p>` : ''}

            <button class="btn w" style="margin-top:14px" id="cl">Cerrar</button>`;

        $('#modal').classList.add('on');

        $('#cl').onclick = () => $('#modal').classList.remove('on');
    }

    let tLeft = 0,
        tInt = null,
        actx = null;

    function beep() {
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();

            const o = actx.createOscillator(),
                g = actx.createGain();

            o.frequency.value = 880;
            g.gain.value = .15;

            o.connect(g).connect(actx.destination);
            o.start();
            o.stop(actx.currentTime + .35);
        } catch (e) {}

        try {
            navigator.vibrate && navigator.vibrate([200, 100, 200]);
        } catch (e) {}
    }

    function tick() {
        const t = $('#timer');

        $('#tt').textContent = tLeft > 0
            ? Math.floor(tLeft / 60) + ':' + pad(tLeft % 60)
            : '¡A darle!';

        t.classList.toggle('end', tLeft <= 0);
    }

    function startTimer() {
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {}

        tLeft = S.prefs.rest;

        $('#timer').classList.add('on');

        tick();
        clearInterval(tInt);

        tInt = setInterval(() => {
            tLeft--;

            tick();

            if (tLeft === 0) beep();

            if (tLeft < -8) {
                clearInterval(tInt);
                $('#timer').classList.remove('on');
            }
        }, 1000);
    }

    const TPL = [
        [
            'Push',
            [0, 3],
            [
                ['Press banca', 4, 8, 40],
                ['Press militar', 3, 10, 20],
                ['Press inclinado mancuernas', 3, 10, 14],
                ['Extensión de tríceps', 3, 12, 15]
            ]
        ],
        [
            'Pull',
            [1, 4],
            [
                ['Dominadas', 4, 8, 0],
                ['Remo con barra', 4, 10, 40],
                ['Jalón al pecho', 3, 12, 35],
                ['Curl de bíceps', 3, 12, 10]
            ]
        ],
        [
            'Pierna',
            [2, 5],
            [
                ['Sentadilla', 4, 8, 50],
                ['Peso muerto rumano', 3, 10, 40],
                ['Prensa', 3, 12, 80],
                ['Elevación de talones', 3, 15, 30]
            ]
        ]
    ];

    const setDay = (k, d) => {
        S.days[k] = { ...d };
        touch('d-' + k);
    };

    let eliminado;
    let posicion;

    document.addEventListener('click', async ev => {
        const b = ev.target.closest('[data-a]');

        if (!b) return;

        const a = b.dataset.a,
            k = today(),
            d = S.days[k],
            e = d?.ex?.[b.dataset.e],
            s = e?.sets?.[b.dataset.s];

        const sync = () => {
            touch('d-' + k);
        };

        switch (a) {
            case 'go':
                location.hash = b.dataset.t;
                break;

            case 'w+':
            case 'w-':
            case 'r+':
            case 'r-': {
                const f = a[0],
                    st = f === 'w' ? 2.5 : 1,
                    v = Math.max(0, (parseFloat(s[f]) || 0) + (a[1] === '+' ? st : -st));

                s[f] = f === 'w' ? Math.round(v * 100) / 100 : Math.round(v);

                b.parentNode.querySelector('input').value = s[f];

                if (f === 'w' && a[1] === '+' && !s.done) {
                    e.sets.forEach((o, i) => {
                        if (i > +b.dataset.s && !o.done && +o.w === +s[f] - st) {
                            o.w = s[f];

                            const inp = document.querySelector(
                                `input[data-f="w"][data-e="${b.dataset.e}"][data-s="${i}"]`
                            );

                            if (inp) inp.value = o.w;
                        }
                    });
                }

                sync();
                break;
            }

            case 'done':
                s.done = !s.done;

                if (s.done) {
                    if (!d.status || d.status === 'none') d.status = '';
                    startTimer();
                }

                sync();
                render();
                break;

            case 'addset': {
                const l = e.sets.at(-1) || { w: 0, r: 10 };

                e.sets.push({
                    w: l.w,
                    r: l.r,
                    done: false
                });

                sync();
                render();
                break;
            }

            case 'delset':
                if (e.sets.length) {
                    e.sets.pop();
                    sync();
                    render();
                }
                break;

            case 'delex':
                if (await ask(`¿Quitar ${e.name} de hoy?`, 'Quitar')) {
                    posicion = +b.dataset.e;
                    eliminado = d.ex.splice(+b.dataset.e, 1);
                    console.log("posicion: " + posicion + ". eliminado: ", eliminado[0  ]);
                    sync();
                }

                render();
                break;

            case 'undoex':
                if(eliminado === undefined){
                    break;
                } 
                d.ex.splice(posicion, 0, eliminado[0]);
                eliminado = undefined;
                console.log("restaurado");
                sync();
                render();
                break;

            case 'addex': {
                const i = $('#newex'),
                    n = i.value.trim();

                if (!n) return i.focus();

                const l = lastFor(n, k);

                d.ex.push({
                    id: uid(),
                    name: n,
                    target: '',
                    sets: (l ? l.sets : [
                        { w: 0, r: 10 },
                        { w: 0, r: 10 },
                        { w: 0, r: 10 }
                    ]).map(x => ({
                        w: +x.w || 0,
                        r: +x.r || 10,
                        done: false
                    }))
                });

                i.value = '';

                sync();
                render();
                break;
            }

            case 'start': {
                const r = S.routines[b.dataset.r];

                const ex = r
                    ? r.ex.map(x => {
                        const l = lastFor(x.name, k);

                        return {
                            id: uid(),
                            name: x.name,
                            target: x.sets + '×' + x.reps,
                            sets: Array.from(
                                { length: Math.max(1, +x.sets || 1) },
                                (_, i) => {
                                    const ls = l && (l.sets[i] || l.sets.at(-1));

                                    return {
                                        w: ls ? +ls.w || 0 : +x.w || 0,
                                        r: ls ? +ls.r || +x.reps : +x.reps || 10,
                                        done: false
                                    };
                                }
                            )
                        };
                    })
                    : [];

                setDay(k, {
                    ...(d || {}),
                    status: '',
                    routine: r ? r.id : '',
                    rname: r ? r.name : 'Entreno libre',
                    ex
                });

                render();

                if (!r) setTimeout(() => $('#newex')?.focus(), 50);

                break;
            }

            case 'rest':
                setDay(k, {
                    ...(d || {}),
                    status: 'rest',
                    ex: d?.ex || []
                });

                render();
                break;

            case 'unrest':
                setDay(k, {
                    ...d,
                    status: ''
                });

                render();
                break;

            case 'reset':
                if (doneSets(d) && !await ask('Perderás las series marcadas hoy. ¿Cambiar rutina?', 'Cambiar')) {
                    return render();
                }

                setDay(k, {
                    note: d.note || '',
                    ex: []
                });

                render();
                break;

            case 'day':
                daySheet(b.dataset.k);
                break;

            case 'mark': {
                const dk = b.dataset.k;

                S.days[dk] = {
                    ...(S.days[dk] || { ex: [] }),
                    status: b.dataset.v
                };

                touch('d-' + dk);
                render();
                daySheet(dk);
                break;
            }

            case 'g+':
            case 'g-':
                S.prefs.goal = Math.min(
                    7,
                    Math.max(1, S.prefs.goal + (a === 'g+' ? 1 : -1))
                );

                touch('prefs');
                render();
                break;

            case 'rs+':
            case 'rs-':
                S.prefs.rest = Math.min(
                    600,
                    Math.max(15, S.prefs.rest + (a === 'rs+' ? 15 : -15))
                );

                touch('prefs');
                render();
                break;

            case 'export': {
                const u = URL.createObjectURL(
                    new Blob([JSON.stringify(S, null, 1)], {
                        type: 'application/json'
                    })
                );

                const l = document.createElement('a');

                l.href = u;
                l.download = 'mi-gym-respaldo-' + today() + '.json';

                document.body.appendChild(l);
                l.click();
                l.remove();

                setTimeout(() => URL.revokeObjectURL(u), 2000);

                toast('Respaldo descargado');
                break;
            }

            case 'import':
                $('#imp').value = '';
                $('#imp').click();
                break;

            case 't+':
                tLeft += 15;
                tick();
                break;

            case 't-':
                tLeft = Math.max(0, tLeft - 15);
                tick();
                break;

            case 'tx':
                clearInterval(tInt);
                $('#timer').classList.remove('on');
                break;

            case 'new':
                editing = {
                    id: uid(),
                    name: '',
                    days: [],
                    ex: [{
                        name: '',
                        sets: 3,
                        reps: 10,
                        w: 0
                    }]
                };

                render();
                break;

            case 'edit':
                editing = clone(S.routines[b.dataset.r]);
                render();
                scrollTo(0, 0);
                break;

            case 'cancel':
                editing = null;
                render();
                break;

            case 'dtog': {
                const i = +b.dataset.i;

                editing.days = editing.days.includes(i)
                    ? editing.days.filter(x => x !== i)
                    : [...editing.days, i];

                b.classList.toggle('on');
                break;
            }

            case 'xadd':
                editing.ex.push({
                    name: '',
                    sets: 3,
                    reps: 10,
                    w: 0
                });

                render();

                document.querySelectorAll('[data-xf="name"]').forEach((x, i, all) => {
                    if (i === all.length - 1) x.focus();
                });

                break;

            case 'xdel':
                editing.ex.splice(+b.dataset.i, 1);
                render();
                break;

            case 'up': {
                const i = +b.dataset.i;

                if (i > 0) {
                    [editing.ex[i - 1], editing.ex[i]] = [
                        editing.ex[i],
                        editing.ex[i - 1]
                    ];

                    render();
                }

                break;
            }

            case 'save': {
                const r = editing;

                r.name = r.name.trim() || 'Mi rutina';

                r.ex = r.ex
                    .filter(x => String(x.name).trim())
                    .map(x => ({
                        name: String(x.name).trim(),
                        sets: Math.max(1, parseInt(x.sets) || 3),
                        reps: Math.max(1, parseInt(x.reps) || 10),
                        w: parseFloat(x.w) || 0
                    }));

                S.routines[r.id] = r;

                touch('r-' + r.id);

                editing = null;

                toast('Rutina guardada');
                render();
                break;
            }

            case 'rdel':
                if (await ask(`¿Eliminar la rutina ${editing.name}? Tu historial no se borra.`, 'Eliminar')) {
                    delete S.routines[editing.id];

                    touch('r-' + editing.id);
                    editing = null;
                }

                render();
                break;

            case 'tpl':
                for (const [n, days, ex] of TPL) {
                    const id = uid();

                    S.routines[id] = {
                        id,
                        name: n,
                        days,
                        ex: ex.map(([name, sets, reps, w]) => ({
                            name,
                            sets,
                            reps,
                            w
                        }))
                    };

                    touch('r-' + id);
                }

                render();
                break;

            case 'sel':
                selEx = selEx === b.dataset.n ? null : b.dataset.n;
                render();
                break;
        }
    });

    document.addEventListener('input', ev => {
        const t = ev.target,
            k = today(),
            d = S.days[k];

        if (t.dataset.f && d) {
            const s = d.ex[t.dataset.e].sets[t.dataset.s];

            s[t.dataset.f] = t.value.replace(',', '.');

            touch('d-' + k);
        } else if (t.id === 'note' && d) {
            d.note = t.value;
            touch('d-' + k);
        } else if (t.dataset.rf && editing) {
            editing[t.dataset.rf] = t.value;
        } else if (t.dataset.xf && editing) {
            editing.ex[t.dataset.i][t.dataset.xf] = t.value;
        }
    });

    document.addEventListener('change', ev => {
        const t = ev.target;

        if (t.dataset.f) {
            const d = S.days[today()],
                s = d.ex[t.dataset.e].sets[t.dataset.s],
                v = parseFloat(s[t.dataset.f]);

            s[t.dataset.f] = isNaN(v) ? 0 : v;
            t.value = s[t.dataset.f];

            touch('d-' + today());
        }
    });

    document.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && ev.target.id === 'newex') {
            ev.preventDefault();
            document.querySelector('[data-a="addex"]').click();
        }
    });

    document.addEventListener('focusin', ev => {
        if (ev.target.dataset.f) ev.target.select();
    });

    let lastDay = today();

    setInterval(() => {
        if (today() !== lastDay) {
            lastDay = today();
            render();
        }
    }, 60000);

    $('#imp').addEventListener('change', async ev => {
        const f = ev.target.files[0];

        if (!f) return;

        try {
            const j = JSON.parse(await f.text());

            if (!j || typeof j.days !== 'object' || typeof j.routines !== 'object') {
                throw 0;
            }

            if (!await ask('Esto reemplaza tus datos actuales por los del respaldo. ¿Continuar?', 'Restaurar')) {
                return;
            }

            S = {
                routines: j.routines,
                days: j.days,
                prefs: {
                    ...S.prefs,
                    ...j.prefs
                }
            };

            saveLocal();

            editing = null;

            render();
            toast('Respaldo restaurado');

        } catch (e) {
            toast('Ese archivo no es un respaldo válido');
        }
    });

    route();

    if ('serviceWorker' in navigator) {
        addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        });
    }
}
