(function() {
  var AUDIO_URL = 'https://res.cloudinary.com/igbx4aum/video/upload/v1795984237/seleccion_de_mono_kof.wav';
  var GANANCIA = 0.15; // Sube o baja entre 0.05 y 1.0

  var ctx = null;
  var bufferListo = null;
  var cargando = false;

  function obtenerContexto() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function() {});
    }
    return ctx;
  }

  function cargarBuffer(contexto, alTerminar) {
    if (bufferListo) {
      if (alTerminar) alTerminar(bufferListo);
      return;
    }
    if (cargando) return;
    cargando = true;
    fetch(AUDIO_URL)
      .then(function(resp) { return resp.arrayBuffer(); })
      .then(function(arr) { return contexto.decodeAudioData(arr); })
      .then(function(decoded) {
        bufferListo = decoded;
        cargando = false;
        if (alTerminar) alTerminar(bufferListo);
      })
      .catch(function() {
        cargando = false;
      });
  }

  function reproducirBuffer(contexto, buf) {
    try {
      var fuente = contexto.createBufferSource();
      var ganancia = contexto.createGain();
      fuente.buffer = buf;
      ganancia.gain.value = GANANCIA;
      fuente.connect(ganancia);
      ganancia.connect(contexto.destination);
      fuente.start(0);
    } catch (e) {}
  }

  document.addEventListener('click', function(ev) {
    if (ev.target && ev.target.closest && ev.target.closest('.eb-nosound')) return; // Anterior/Siguiente sin sonido
    var enlace = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (enlace && enlace.getAttribute('href') && enlace.getAttribute('href') !== '#') {
      return;
    }
    var contexto = obtenerContexto();
    if (!contexto) return;
    cargarBuffer(contexto, function(buf) {
      reproducirBuffer(contexto, buf);
    });
  });
})();
