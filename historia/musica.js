/* Música original, gerada pelo próprio navegador (sem arquivos de áudio):
   uma valsa lenta de caixinha de música com acordes macios.
   Na solidão da noite soa em tom menor; quando a cuidadora chega, passa para tom maior. */
(() => {
  const botao = document.getElementById('som');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!botao) return;
  if (!Audio) { botao.hidden = true; return; }

  const TEMPO = 60/76;                       // duração de cada batida (3 por compasso)
  const nota = n => 440*Math.pow(2, (n - 69)/12);
  // cada compasso: acorde (notas MIDI) e melodia [batida, nota, duração em batidas]
  const NOITE = [
    [[45,57,60,64], [[0,76,2], [2,72,1]]],
    [[41,57,60,65], [[0,74,3]]],
    [[48,55,60,64], [[0,72,2], [2,76,1]]],
    [[43,55,59,62], [[0,74,3]]],
    [[45,57,60,64], [[0,76,1], [1,81,2]]],
    [[41,57,60,65], [[0,77,2], [2,76,1]]],
    [[38,57,62,65], [[0,74,2], [2,72,1]]],
    [[40,56,59,64], [[0,71,3]]],
  ];
  const DIA = [
    [[48,55,60,64], [[0,76,1], [1,79,1], [2,84,1]]],
    [[43,55,59,62], [[0,83,2], [2,79,1]]],
    [[45,57,60,64], [[0,81,1], [1,84,1], [2,81,1]]],
    [[40,55,59,64], [[0,79,3]]],
    [[41,57,60,65], [[0,77,1], [1,81,1], [2,84,1]]],
    [[48,55,60,64], [[0,79,2], [2,76,1]]],
    [[38,57,62,65], [[0,74,1], [1,77,1], [2,81,1]]],
    [[43,55,59,65], [[0,79,2], [2,74,1]]],
  ];

  let ctx, mestre, eco, medidor, proximo = 0, compasso = 0, relogio = 0, ligada = false, espera = 0;

  function preparar() {
    ctx = new Audio();
    mestre = ctx.createGain(); mestre.gain.value = 0;
    const suave = ctx.createBiquadFilter(); suave.type = 'lowpass'; suave.frequency.value = 3200;
    medidor = ctx.createAnalyser(); medidor.fftSize = 2048;
    mestre.connect(suave); suave.connect(medidor); medidor.connect(ctx.destination);
    eco = ctx.createDelay(1); eco.delayTime.value = TEMPO*.75;
    const volta = ctx.createGain(); volta.gain.value = .32;
    const saida = ctx.createGain(); saida.gain.value = .35;
    eco.connect(volta); volta.connect(eco); eco.connect(saida); saida.connect(mestre);
  }

  function tocar(freq, quando, dur, vol, tipo, ataque, comEco) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(0, quando);
    g.gain.linearRampToValueAtTime(vol, quando + ataque);
    g.gain.exponentialRampToValueAtTime(.0001, quando + dur);
    o.connect(g); g.connect(mestre); if (comEco) g.connect(eco);
    o.start(quando); o.stop(quando + dur + .05);
  }

  function escrever(t0) {
    const rolagem = scrollY/Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const dia = rolagem > .4;
    const [acorde, melodia] = (dia ? DIA : NOITE)[compasso++ % 8];
    tocar(nota(acorde[0]), t0, TEMPO*3.2, .16, 'sine', .08);                       // baixo
    acorde.slice(1).forEach(n => tocar(nota(n), t0, TEMPO*3.6, .045, 'triangle', .5));   // cama
    for (let b = 1; b < 3; b++) tocar(nota(acorde[1 + b % 3] + 12), t0 + b*TEMPO, TEMPO*1.4, dia ? .04 : .025, 'sine', .02);
    melodia.forEach(([b, n, d]) => {                                               // caixinha de música
      const q = t0 + b*TEMPO;
      tocar(nota(n), q, TEMPO*(d + .8), .13, 'sine', .008, true);
      tocar(nota(n)*3, q, TEMPO*.6, .012, 'sine', .005);
    });
  }

  function agendar() {                        // escreve os compassos um pouco à frente
    if (ctx.state !== 'running') return;
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + .08;
    while (proximo < ctx.currentTime + .6) { escrever(proximo); proximo += TEMPO*3; }
  }

  function mostrar() {
    botao.textContent = ligada ? '🔊 Música' : '🔈 Ligar música';
    botao.setAttribute('aria-pressed', ligada);
  }

  function ligar(sim) {
    ligada = sim; mostrar();
    clearTimeout(espera); clearInterval(relogio);
    if (!ctx) { if (!sim) return; preparar(); }
    const agora = ctx.currentTime;
    mestre.gain.cancelScheduledValues(agora);
    mestre.gain.setValueAtTime(mestre.gain.value, agora);
    mestre.gain.linearRampToValueAtTime(sim ? .8 : 0, agora + (sim ? 1.2 : .4));
    if (sim) ctx.resume().then(() => { if (!ligada) return; clearInterval(relogio); agendar(); relogio = setInterval(agendar, 150); });
    else espera = setTimeout(() => ctx.suspend(), 500);
  }

  botao.addEventListener('click', () => ligar(!ligada));
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !ligada) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  window.musica = { estado: () => {
    if (!ctx) return { ligada, contexto: null, volume: 0 };
    const a = new Float32Array(medidor.fftSize); medidor.getFloatTimeDomainData(a);
    return { ligada, contexto: ctx.state, compassos: compasso, volume: Math.max(...a.map(Math.abs)) };
  } };
  mostrar();
})();
