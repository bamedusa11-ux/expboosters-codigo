  (function() {
    var SONIDO_HOVER_URL = 'https://res.cloudinary.com/igbx4aum/video/upload/v1795984276/mover_mono_kof.wav';
    var SONIDO_SELECCION_URL = 'https://res.cloudinary.com/igbx4aum/video/upload/v1795984237/seleccion_de_mono_kof.wav';

    var VOLUMEN_HOVER = 0.14;
    var VOLUMEN_SELECCION = 0.25;

    var ctx = null;
    var bufHover = null;
    var bufSeleccion = null;
    var fuenteActiva = null;
    var ultimoHoverEl = null;
    var ultimoHoverTs = 0;
    var ultimoClickTs = 0;

    function getCtx() {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function() {});
      }
      return ctx;
    }

    function cargarAudio(url, onReady) {
      if (!url) return;
      var contexto = getCtx();
      if (!contexto) return;
      fetch(url)
        .then(function(r) { return r.arrayBuffer(); })
        .then(function(arr) { return contexto.decodeAudioData(arr); })
        .then(function(dec) { if (onReady) onReady(dec); })
        .catch(function() {});
    }

    function asegurarBuffers() {
      var contexto = getCtx();
      if (!contexto) return;
      if (!bufHover) {
        cargarAudio(SONIDO_HOVER_URL, function(d) { bufHover = d; });
      }
      if (!bufSeleccion) {
        cargarAudio(SONIDO_SELECCION_URL, function(d) { bufSeleccion = d; });
      }
    }

    function detenerSonidoActual() {
      if (fuenteActiva) {
        try {
          fuenteActiva.stop(0);
        } catch (e) {}
        try {
          fuenteActiva.disconnect();
        } catch (e) {}
        fuenteActiva = null;
      }
    }

    // Reproduce SOLO el sonido pedido (hover O seleccion), cortando cualquiera que estuviera sonando
    function reproducirExclusivo(tipo) {
      var esSel = (tipo === 'seleccion');
      var buffer = esSel ? bufSeleccion : bufHover;
      var contexto = getCtx();
      if (!contexto || contexto.state !== 'running' || !buffer) {
        asegurarBuffers();
        return;
      }

      detenerSonidoActual();

      try {
        var src = contexto.createBufferSource();
        src.buffer = buffer;
        var gain = contexto.createGain();
        gain.gain.value = esSel ? VOLUMEN_SELECCION : VOLUMEN_HOVER;
        src.connect(gain);
        gain.connect(contexto.destination);
        src.onended = function() {
          if (fuenteActiva === src) fuenteActiva = null;
        };
        fuenteActiva = src;
        src.start(0);
      } catch (e) {}
    }

    // Excluye botones de "Siguiente" y "Anterior"
    function esSiguienteOAnterior(el) {
      if (!el || el.nodeType !== 1) return false;
      var objetivo = el.closest
        ? el.closest('button, a, [role="button"], #eb-btn-prev, #eb-btn-next, .eb-rbtn')
        : el;
      var ref = objetivo || el;
      if (el.closest && el.closest('.eb-nosound')) return true;

      var id = (ref.id || '').toLowerCase();
      if (id === 'eb-btn-prev' || id === 'eb-btn-next' || id.indexOf('prev') !== -1 || id.indexOf('next') !== -1) {
        return true;
      }
      if (ref.classList && ref.classList.contains('eb-rbtn')) {
        return true;
      }

      var txt = (ref.textContent || ref.getAttribute('aria-label') || ref.getAttribute('title') || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

      if (txt === 'siguiente' || txt === 'anterior' || txt === 'next' || txt === 'prev' || txt === 'previous') {
        return true;
      }
      return false;
    }

    // 1. Solo cursor encima (mouseover): reproduce mover_mono_kof.wav
    document.addEventListener('mouseover', function(ev) {
      var target = ev.target;
      if (!target || target === document || target === document.documentElement) return;
      if (esSiguienteOAnterior(target)) return;

      var ahora = Date.now();
      // Evita disparar hover justo al hacer clic/seleccionar
      if (ahora - ultimoClickTs < 250) return;
      if (target === ultimoHoverEl && (ahora - ultimoHoverTs) < 150) return;

      ultimoHoverEl = target;
      ultimoHoverTs = ahora;

      reproducirExclusivo('hover');
    }, true);

    // 2. Solo selección (click): corta el hover y reproduce seleccion_de_mono_kof.wav
    document.addEventListener('click', function(ev) {
      asegurarBuffers();
      if (esSiguienteOAnterior(ev.target)) return;
      ultimoClickTs = Date.now();
      reproducirExclusivo('seleccion');
    }, true);

    // 3. Si el usuario arrastra y selecciona texto sin haber hecho clic simple
    document.addEventListener('mouseup', function(ev) {
      asegurarBuffers();
      if (esSiguienteOAnterior(ev.target)) return;
      var ahora = Date.now();
      if (ahora - ultimoClickTs < 120) return;
      var sel = window.getSelection ? String(window.getSelection()).trim() : '';
      if (sel.length > 0) {
        ultimoClickTs = ahora;
        reproducirExclusivo('seleccion');
      }
    }, true);
  })();
