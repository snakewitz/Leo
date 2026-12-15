/* ============================================================
   STATION ZIRKUS-9 – eine Gruselgeschichte, in der DU entscheidest.
   *Wörter in Sternchen* flackern wie ein Glitch.
   ============================================================ */
(function () {
  'use strict';
  const box = document.getElementById('storyBox');
  if (!box) return;
  const $ = id => document.getElementById(id);
  const elText = $('storyText'), elChoices = $('storyChoices'), elScene = $('storyScene'),
        elEnd = $('storyEnd'), elInv = $('storyInv'), elEnds = $('storyEnds'), droneBtn = $('droneBtn');
  const sfx = (n) => { try { window.Sound.fx[n](); } catch (e) {} };

  const ENDINGS = {
    party:    { title: 'ÜBERRASCHUNG!',            emoji: '🎂', hint: 'Das Beste kommt zum Schluss.' },
    direktor: { title: 'Leo, Direktor des Kosmos', emoji: '👑', hint: 'Geheimes Ende – du brauchst Freunde.' },
    reset:    { title: 'Endlosschleife',           emoji: '🔁', hint: 'Manche Knöpfe sollte man nicht drücken.' },
    flucht:   { title: 'Der blinde Passagier',     emoji: '🎩', hint: 'Entkommen ist nicht immer entkommen.' },
    show:     { title: 'Teil der Show',            emoji: '🎭', hint: 'Mitspielen hat seinen Preis.' }
  };

  /* scene: Hintergrund-Stimmung | icon: großes Emoji | fx: 'glitch' (Schreck) */
  const N = {
    start: {
      scene: 'space', icon: '🛰️',
      text: [
        'Dein Funkgerät knistert. *»Hier... Zirkus-9... bitte... kommt... die Show... hört nicht auf...«*',
        'Du bist Leo, der jüngste Techniker der Raumflotte – und der Einzige, der nah genug dran ist. Vor dir schwebt eine Raumstation in Form eines riesigen Zirkuszelts. Rot-weiße Streifen, kaputte Lichterketten, und aus den Lautsprechern dudelt leise eine Spieluhr.',
        'Dein Schiff dockt mit einem Zischen an. Die Schleuse öffnet sich. Niemand begrüßt dich.'
      ],
      choices: [
        { t: 'Durch den Haupteingang in die Manege', to: 'manege' },
        { t: 'Durch den Seitengang zum Maschinenraum', to: 'maschine' }
      ]
    },

    manege: {
      scene: 'tent', icon: '🎪',
      text: [
        'Die Manege ist riesig und leer. Tausende Sitze, alle unbesetzt – bis auf einen. Auf Platz Nummer 12 liegt ein Geschenk mit Schleife. Auf dem Etikett steht: *»Für Leo.«*',
        'Moment mal. Woher wissen die, dass du kommst? Über dir flackert ein Scheinwerfer und folgt dir durch die Manege. Sein Licht ist *warm*, als hätte gerade jemand davor gestanden.'
      ],
      choices: [
        { t: 'Das Geschenk öffnen', to: 'geschenk' },
        { t: 'Laut »Hallo?« rufen', to: 'hallo' },
        { t: 'Leise den Ausgang hinter der Bühne suchen', to: 'schleichen' }
      ]
    },

    geschenk: {
      scene: 'tent', icon: '🎁', set: ['lamp', 'chip'], fx: 'glitch',
      text: [
        'Du ziehst an der Schleife. Aus den Lautsprechern spielt die Spieluhr plötzlich ein Lied *rückwärts*. Es klingt verdächtig nach »Happy Birthday«.',
        'In der Schachtel liegen eine silberne Taschenlampe und ein kleiner Chip mit der Aufschrift **ZUTRITT: DIREKTOR**. Du steckst beides ein.',
        'Dann gehen alle Lichter aus.'
      ],
      choices: [{ t: 'Weiter ...', to: 'dunkel' }]
    },

    hallo: {
      scene: 'tent', icon: '📣', fx: 'glitch',
      text: [
        'Dein »Hallo?« hallt tausendfach durchs Zelt. Dann antwortet etwas. Nicht mit deiner Stimme. Erst ein Kichern, dann eine Stimme von ganz weit oben:',
        '*»Ein Gast! Ein echter Gast! Die Show kann beginnen!«*',
        'Klack. Alle Lichter gehen aus.'
      ],
      choices: [{ t: 'Weiter ...', to: 'dunkel' }]
    },

    dunkel: {
      scene: 'dark', icon: '🌑',
      text: [
        'Absolute Dunkelheit. Du hörst deinen eigenen Herzschlag. Und noch etwas anderes: *tap ... tap ... tap ...*',
        'Schritte. Ganz langsam. Im Takt der Spieluhr. Sie kommen von allen Seiten.'
      ],
      choices: [
        { t: 'Taschenlampe anmachen', to: 'licht', if: 'lamp' },
        { t: 'Im Dunkeln weiterschleichen', to: 'schleichen' },
        { t: 'Einfach stehen bleiben und nicht atmen', to: 'erstarren' }
      ]
    },

    licht: {
      scene: 'tent', icon: '🔦', fx: 'glitch',
      text: [
        'Der Lichtkegel schneidet durch die Dunkelheit. Auf den Sitzen sitzen jetzt Figuren! Dutzende Puppen mit Hüten und Glöckchen, alle Köpfe zu dir gedreht.',
        'Als du den Strahl bewegst, drehen sie sich *nicht* mit. Sie zeigen alle auf dieselbe Tür neben der Bühne: **KOMMANDOZENTRALE**.'
      ],
      choices: [
        { t: 'Zur Tür gehen', to: 'kommando' },
        { t: 'Das Gesicht der nächsten Puppe anleuchten', to: 'puppe' }
      ]
    },

    puppe: {
      scene: 'glitch', icon: '📺', set: ['code'], fx: 'glitch',
      text: [
        'Das Gesicht der Puppe ist ein Bildschirm. Darauf flackert ein Pixel-Grinsen: ein rundes Auge und ein X.',
        '*»Geh nicht rein, Leo«*, flüstert es mit Roboterstimme. *»Er sammelt Gäste. Niemand geht jemals zurück ins Publikum.«* Dann fällt der Bildschirm aus.',
        'Auf der Rückseite der Puppe klebt ein Zettel: **CODE: 1-2-1-2**. Den merkst du dir.'
      ],
      choices: [{ t: 'Zur Kommandozentrale', to: 'kommando' }]
    },

    schleichen: {
      scene: 'dark', icon: '🎩', fx: 'glitch',
      text: [
        'Du tastest dich an den Sitzreihen entlang. Etwas Kaltes streift deine Hand. Ein Zylinderhut. Er schwebt. Ganz allein.',
        'Unter dem Hut öffnet sich ein riesiges Auge. Es starrt dich an, und darunter wächst ein Grinsen aus unzähligen Zähnen. Dann tritt der Hut zur Seite und gibt den Weg zu einer Tür frei, ganz so, als würde er dich *einladen*.'
      ],
      choices: [
        { t: 'Dem Hut folgen', to: 'kommando' },
        { t: 'Zurück zu deinem Schiff rennen!', to: 'kapsel' }
      ]
    },

    erstarren: {
      scene: 'dark', icon: '🧍',
      text: [
        'Du erstarrst wie eine Statue. Die Schritte kommen näher und gehen einmal um dich herum. Ein kalter Atem an deinem Ohr: *»Du bist ein guter Gast. Du spielst mit.«*',
        'Dann geht das Licht wieder an. Und vor dir schwebt er.'
      ],
      choices: [{ t: 'Den Blick heben', to: 'direktor' }]
    },

    maschine: {
      scene: 'engine', icon: '⚙️',
      text: [
        'Der Maschinenraum ist ein Labyrinth aus Rohren und blinkenden Lampen. In der Mitte stehen silberne Roboter-Affen, mitten in der Bewegung eingefroren. An der Wand hängt ein Schild: *»AFFEN-JAGD: Wer erwischt wird, glitcht!«*',
        'Einer der Affen hebt langsam den Kopf. Seine Augen leuchten rot. *»TAG!«*, scheppert er. *»DU BIST ES!«*',
        'Und alle Affen erwachen gleichzeitig.'
      ],
      choices: [
        { t: 'Wie in VR: mit Armschwung wegrennen!', to: 'affenrennen' },
        { t: 'Stehen bleiben und mit den Affen reden', to: 'affenreden' }
      ]
    },

    affenrennen: {
      scene: 'engine', icon: '🦍', fx: 'glitch',
      text: [
        'Du schwingst die Arme, stößt dich von Rohren ab, springst von Wand zu Wand. Du bist ein Naturtalent! Die Affen jagen hinter dir her, aber du bist schneller.',
        'Am Ende des Gangs: eine Metalltür mit Kartenleser. Die Affen holen auf.'
      ],
      choices: [
        { t: 'Den Chip benutzen', to: 'kommando', if: 'chip' },
        { t: 'Durch den Lüftungsschacht krabbeln', to: 'lueftung' }
      ]
    },

    affenreden: {
      scene: 'engine', icon: '💬', set: ['chip', 'apes'],
      text: [
        'Die Affen halten an. Der Anführer legt den Kopf schief. *»Du ... redest? Das tut sonst niemand. Alle rennen immer weg.«*',
        'Er erzählt, dass die Affen seit Jahren Fangen spielen und nie jemand mit ihnen redet. *»Der Direktor hat uns hier eingesperrt. Er will, dass niemand die Show verlässt.«*',
        'Der Anführer drückt dir einen kleinen Chip in die Hand: **ZUTRITT: DIREKTOR**. *»Wir kommen mit.«*'
      ],
      choices: [{ t: 'Gemeinsam zur Kommandozentrale', to: 'kommando' }]
    },

    lueftung: {
      scene: 'dark', icon: '🕳️',
      text: [
        'Du kriechst durch den engen Schacht. Hinter dir hallt das Scheppern der Affen. Vor dir wird es heller – eine Rettungskapsel, startklar!'
      ],
      choices: [{ t: 'Zur Kapsel', to: 'kapsel' }]
    },

    kapsel: {
      scene: 'space', icon: '🚀',
      text: [
        'Du erreichst dein Schiff. Die Schleuse schließt sich hinter dir. Auf dem Bildschirm blinkt: *»START MÖGLICH.«*',
        'Du könntest sofort fliehen. Oder doch noch mal zurück zur Station?'
      ],
      choices: [
        { t: 'Starten und so weit weg wie möglich fliegen', to: 'end_flucht' },
        { t: 'Nein, ich will wissen, was hier los ist', to: 'kommando' }
      ]
    },

    kommando: {
      scene: 'control', icon: '📡',
      text: [
        'Du stehst in der Kommandozentrale hinter der Bühne. Wände voller Bildschirme. Auf jedem ein Besucher, der je hier war – alle lächeln, alle starren ins Leere. Auf dem untersten steht: *LEO – LADE 99 %*.',
        'In der Mitte: eine schwere Tür mit der Aufschrift **DIREKTOR**.'
      ],
      choices: [
        { t: 'Mit dem Chip öffnen', to: 'direktor_chip', if: 'chip' },
        { t: 'Den Code 1-2-1-2 eingeben', to: 'direktor_chip', if: 'code' },
        { t: 'Die Tür aufbrechen', to: 'direktor' },
        { t: 'Zurück zum Schiff', to: 'kapsel' }
      ]
    },

    direktor: {
      scene: 'void', icon: '👁️', fx: 'glitch',
      text: [
        'Vor dir schwebt der Direktor: ein Zylinder, ein riesiges Auge, ein Grinsen aus Zähnen, und zwei weiße Handschuhe, die ohne Arme in der Luft kreisen.',
        '*»WILLKOMMEN, LEO! Du bist so lange erwartet worden! Bleib doch. Bleib für immer. Die Show braucht dich!«*',
        'Du hast keinen Schlüssel, keinen Plan. Nur zwei Möglichkeiten.'
      ],
      choices: [
        { t: 'Wegrennen!', to: 'kapsel' },
        { t: '»Okay. Ich spiele mit.«', to: 'end_show' }
      ]
    },

    direktor_chip: {
      scene: 'party', icon: '🎩', fx: 'glitch',
      text: [
        'Du hältst den Chip hoch. Die Tür gleitet auf. Der Direktor erstarrt. Sein riesiges Auge wird klein.',
        '*»Ein Direktor-Chip ... Das bedeutet ... du bist ...«* Seine Stimme wird leise, fast schüchtern. *»Ich bin nur ein einsames Programm, Leo. Seit Jahren kommt niemand mehr zur Show. Aber heute stand in meinem Kalender: ein Gast, der heute Geburtstag hat. 12 Jahre. Ich wollte nur, dass jemand kommt.«*',
        'Hinter ihm gehen alle Bildschirme an. Sie zeigen Konfetti. Die Puppen im Zelt klatschen. Alles war ein Gruselspiel, das ein sehr einsamer Direktor für dich vorbereitet hat.',
        'Was machst du?'
      ],
      choices: [
        { t: 'Mit ihm feiern!', to: 'end_party' },
        { t: 'Die Show übernehmen: »Ich bin ab jetzt der Direktor.«', to: 'end_direktor', if: 'apes' },
        { t: 'Den roten Reset-Knopf drücken', to: 'end_reset' }
      ]
    },

    /* ---------- Enden ---------- */
    end_party: {
      scene: 'party', icon: '🎂', end: 'party',
      text: [
        '*»ÜBERRASCHUNG!«*, brüllen die Puppen im Chor. Aus den Lautsprechern ertönt endlich das Lied, diesmal richtig herum. Der Direktor zaubert einen riesigen Kuchen mit 12 Kerzen aus dem Nichts. Die Roboter-Affen tanzen und jagen sich lachend durch die Manege.',
        'Du pustest die Kerzen aus. Der Direktor weint (vor Glück) kleine Pixel.',
        '**Alles Gute zum Geburtstag, Leo!** Das Gruseln war nur der Anfang der Party.'
      ]
    },
    end_direktor: {
      scene: 'void', icon: '👑', end: 'direktor',
      text: [
        'Der Direktor reicht dir seinen Zylinder. Er passt perfekt. Die Affen jubeln, die Puppen verbeugen sich.',
        '*»Direktor Leo«*, sagt der alte Direktor leise. *»Mach etwas Neues daraus. Etwas Besseres.«*',
        'Du drückst einen Knopf, und die ganze Station dreht sich. Manegen entstehen, Planeten tauchen auf, ein Gorilla-Parcours schwebt vorbei. Aus dem gruseligen Zirkus wird der coolste Freizeitpark der Galaxie.',
        '*Du bist jetzt der Direktor des Kosmos.*'
      ]
    },
    end_reset: {
      scene: 'glitch', icon: '🔁', end: 'reset', fx: 'glitch',
      text: [
        'Du drückst den roten Knopf. Stille. Dunkelheit. Dann geht das Licht an, und du stehst wieder in der Schleuse deines Schiffes.',
        'Dein Funkgerät knistert: *»Hier ... Zirkus-9 ... bitte ... kommt ... die Show ... hört nicht auf ...«*',
        'Es ist deine eigene Stimme.'
      ]
    },
    end_flucht: {
      scene: 'space', icon: '🎩', end: 'flucht', fx: 'glitch',
      text: [
        'Du gibst Vollgas. Zirkus-9 wird kleiner und kleiner, bis nur noch ein roter Punkt übrig ist. Geschafft!',
        'Zu Hause packst du deine Tasche aus. Taschenlampe, Funkgerät ... und ein winziger Zylinderhut, den du noch nie gesehen hast.',
        'Der Hut dreht sich langsam zu dir um. Unter der Krempe öffnet sich ein Auge.',
        '*»Die Show geht jetzt bei dir zu Hause weiter.«*'
      ]
    },
    end_show: {
      scene: 'glitch', icon: '🎭', end: 'show', fx: 'glitch',
      text: [
        'Du sagst Ja. Pixel flimmern über deine Haut. Als du die Augen öffnest, stehst du auf der Bühne, in einem bunten Kostüm mit Glöckchenhut. Tausend Puppen applaudieren.',
        'Aber seltsam: Du darfst die Show jetzt selbst schreiben. Jede Nummer, jeden Trick, jedes Monster.',
        'Vielleicht animierst du irgendwann einen Film, der so gut ist, dass jemand die Tür von innen aufmacht. *Vielleicht.*'
      ]
    }
  };

  /* ---------- Spielzustand ---------- */
  let flags = {}, token = 0, typing = false, skipFn = null;
  let found = new Set(JSON.parse(localStorage.getItem('leo.ends') || '[]'));

  function parse(line) {
    const out = []; const re = /\*\*(.+?)\*\*|\*(.+?)\*/g; let last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) out.push({ t: line.slice(last, m.index) });
      out.push(m[1] ? { t: m[1], b: 1 } : { t: m[2], gl: 1 });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: line.slice(last) });
    return out;
  }

  function renderInv() {
    const items = [];
    if (flags.lamp) items.push('🔦 Taschenlampe');
    if (flags.chip) items.push('💳 Direktor-Chip');
    if (flags.code) items.push('📝 Code 1-2-1-2');
    if (flags.apes) items.push('🦍 Affen-Freunde');
    elInv.innerHTML = items.length ? items.map(i => '<span>' + i + '</span>').join('') : '<em>Rucksack leer</em>';
  }

  function renderEnds() {
    elEnds.innerHTML = Object.keys(ENDINGS).map(k => {
      const e = ENDINGS[k], ok = found.has(k);
      return '<li class="' + (ok ? 'found' : '') + '" title="' + (ok ? e.title : e.hint) + '"><span>' + (ok ? e.emoji : '❔') + '</span>' + (ok ? e.title : '???') + '</li>';
    }).join('');
    $('storyCount').textContent = found.size + ' / ' + Object.keys(ENDINGS).length;
  }

  function go(id) {
    const n = N[id]; token++; const my = token;
    (n.set || []).forEach(f => flags[f] = true);
    renderInv();
    elChoices.innerHTML = ''; elText.innerHTML = ''; elEnd.hidden = true;
    elScene.textContent = n.icon || '🎪';
    box.dataset.scene = n.scene || 'tent';
    if (n.fx === 'glitch') {
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      sfx('thump'); setTimeout(() => sfx('glitch'), 120);
    }

    const paras = n.text.map(parse);
    const done = () => {
      if (my !== token) return;
      typing = false; skipFn = null;
      if (n.end) { finishEnding(n); return; }
      (n.choices || []).forEach(c => {
        if (c.if && !flags[c.if]) return;
        const b = document.createElement('button');
        b.className = 'choice'; b.textContent = c.t;
        b.onclick = () => { sfx('click'); go(c.to); };
        elChoices.appendChild(b);
      });
    };

    // Schreibmaschinen-Effekt
    typing = true;
    const spans = [];
    paras.forEach(segs => {
      const p = document.createElement('p'); elText.appendChild(p);
      segs.forEach(s => {
        const sp = document.createElement('span');
        if (s.gl) { sp.className = 'glitch'; sp.dataset.text = s.t; }
        if (s.b) sp.className = 'bold';
        p.appendChild(sp); spans.push({ sp, text: s.t, gl: s.gl });
      });
    });
    let si = 0, ci = 0;
    skipFn = () => {
      spans.forEach(o => { o.sp.textContent = o.text; if (o.gl) o.sp.dataset.text = o.text; });
      si = spans.length; done();
    };
    (function tick() {
      if (my !== token || si >= spans.length) return;
      const o = spans[si];
      ci += 2;
      o.sp.textContent = o.text.slice(0, ci);
      if (o.gl) o.sp.dataset.text = o.text.slice(0, ci);
      if (ci >= o.text.length) { si++; ci = 0; if (si >= spans.length) { done(); return; } }
      setTimeout(tick, 16);
    })();
  }

  function finishEnding(n) {
    const e = ENDINGS[n.end];
    const isNew = !found.has(n.end);
    found.add(n.end);
    localStorage.setItem('leo.ends', JSON.stringify([...found]));
    renderEnds();
    elEnd.hidden = false;
    $('endTitle').textContent = e.emoji + ' Ende: ' + e.title;
    $('endInfo').textContent = (isNew ? 'Neues Ende entdeckt! ' : 'Dieses Ende kennst du schon. ') + found.size + ' von ' + Object.keys(ENDINGS).length + ' gefunden.';
    if (isNew) { sfx('win'); if (window.FX) window.FX.confetti(window.innerWidth / 2, window.innerHeight / 2, 60); }
    if (found.size >= 2 && window.Quests) window.Quests.complete('story');
  }

  function restart() { flags = {}; go('start'); }

  box.addEventListener('click', e => { if (typing && skipFn && !e.target.closest('button')) skipFn(); });
  $('endRestart').addEventListener('click', () => { sfx('click'); restart(); });
  if (droneBtn) droneBtn.addEventListener('click', () => {
    const on = droneBtn.getAttribute('aria-pressed') !== 'true';
    window.Sound.resume();
    window.Sound.drone(on);
    droneBtn.setAttribute('aria-pressed', on);
    droneBtn.textContent = on ? '🔊 Gruselmusik an' : '🔇 Gruselmusik aus';
  });

  renderEnds();
  restart();
})();
