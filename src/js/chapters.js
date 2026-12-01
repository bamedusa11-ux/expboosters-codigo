  (function() {
    var base = window.location.origin;
    // En la sección Capítulos, mostrar la lista en el centro del sitio.
    if (/^\/search\/label\/Capitulo\/?$/i.test(window.location.pathname)) {
      document.body.classList.add('eb-capitulos-page');
    }

    // 1. Enlaces de los botones superiores
    var lCap = document.getElementById('eb-link-cap');
    var lGal = document.getElementById('eb-link-gal');
    var lExt = document.getElementById('eb-link-ext');
    if (lCap) lCap.href = base + '/search/label/Capitulo?max-results=100';
    if (lGal) lGal.href = base + '/search/label/Arte?max-results=100';
    if (lExt) lExt.href = base + '/search/label/Extras?max-results=100';

    function limpiar(txt) {
      return (txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    }

    function sacarNum(titulo) {
      var t = titulo || '';
      var m = t.match(/(?:cap[ií]tulo|cap\.?|ep\.?|episodio|#)\s*0*(\d+)/i);
      if (m && m[1]) return parseInt(m[1], 10);
      var n = t.match(/0*(\d+)/);
      return n ? parseInt(n[1], 10) : 99999;
    }

    var registro = {};

    function registrarCapitulos(arr) {
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        var key = (it.url && it.url !== '#') ? it.url.split('?')[0] : limpiar(it.titulo);
        if (!registro[key]) {
          registro[key] = it;
        } else {
          if (!registro[key].img && it.img) registro[key].img = it.img;
          if (registro[key].num === 99999 && it.num < 99999) registro[key].num = it.num;
        }
      }

      var listaFinal = [];
      for (var k in registro) {
        if (registro.hasOwnProperty(k)) listaFinal.push(registro[k]);
      }

      listaFinal.sort(function(a, b) {
        if (a.num !== b.num) return a.num - b.num;
        return a.titulo.localeCompare(b.titulo);
      });

      dibujar(listaFinal);
    }

    var capitulosActuales = [];
    var ordenAscendente = true; // capítulo 1, 2, 3... (del más antiguo al más reciente)

    function dibujarListaCapitulos() {
      var lista = document.getElementById('eb-sidebar-list');
      if (!lista) return;
      var ordenados = capitulosActuales.slice().sort(function(a, b) {
        if (a.num !== b.num) return ordenAscendente ? a.num - b.num : b.num - a.num;
        var cmp = a.titulo.localeCompare(b.titulo);
        return ordenAscendente ? cmp : -cmp;
      });
      var htmlL = '';
      for (var j = 0; j < ordenados.length; j++) {
        var item = ordenados[j];
        var numTag = item.num < 99999 ? ('#' + item.num) : 'CAP';
        htmlL += '<li><a href="' + item.url + '"><span>' + item.titulo + '</span><span style="color:#a6eaff;">' + numTag + '</span></a></li>';
      }
      lista.innerHTML = htmlL;
      var botonOrden = document.getElementById('eb-sort-chapters');
      if (botonOrden) {
        botonOrden.textContent = ordenAscendente
          ? 'Ver del más reciente al más antiguo'
          : 'Ver del más antiguo al más reciente';
        botonOrden.setAttribute('aria-label', botonOrden.textContent);
      }
    }

    var botonOrdenCapitulos = document.getElementById('eb-sort-chapters');
    if (botonOrdenCapitulos) {
      botonOrdenCapitulos.addEventListener('click', function() {
        ordenAscendente = !ordenAscendente;
        dibujarListaCapitulos();
      });
    }

    function dibujar(caps) {
      var carrusel = document.getElementById('eb-carousel');
      var lista = document.getElementById('eb-sidebar-list');
      capitulosActuales = caps.slice();

      if (!caps.length) {
        if (carrusel) carrusel.innerHTML = '<span style="color:#9bc5d6;font-size:13px;">Etiqueta tus capítulos con <b>Capitulo</b> y ponles número (ej. Capítulo 1).</span>';
        if (lista) lista.innerHTML = '<li style="color:#9bc5d6;font-size:13px;">Sin capítulos encontrados aún.</li>';
        return;
      }

      if (carrusel) {
        var htmlC = '';
        for (var i = 0; i < caps.length; i++) {
          var c = caps[i];
          var badge = c.num < 99999 ? ('CAP. ' + c.num) : 'CAPÍTULO';
          var foto = c.img
            ? '<img src="' + c.img + '" alt=""/>'
            : '<div class="eb-card-empty">EXPBOOSTERS</div>';
          htmlC += '<a class="eb-card" href="' + c.url + '">' + foto +
                   '<div class="eb-card-info"><span class="eb-card-num">' + badge + '</span>' +
                   '<div class="eb-card-title">' + c.titulo + '</div></div></a>';
        }
        carrusel.innerHTML = htmlC;
      }

      if (lista) dibujarListaCapitulos();
    }

    // 2. Leer primero las entradas ya visibles en el DOM (nunca falla por feed)
    function leerDOM() {
      var posts = document.querySelectorAll('.post');
      var res = [];
      for (var i = 0; i < posts.length; i++) {
        var p = posts[i];
        var link = p.querySelector('.post-title a, h3 a, h2 a, h1 a');
        var titulo = link ? link.textContent.trim() : '';
        var url = link ? link.getAttribute('href') : window.location.href;
        var imgEl = p.querySelector('.post-body img, img');
        var img = imgEl ? imgEl.getAttribute('src') : '';

        var labels = p.querySelectorAll('.post-labels a, a[rel="tag"]');
        var esCap = false;
        for (var j = 0; j < labels.length; j++) {
          var ltxt = limpiar(labels[j].textContent);
          if (ltxt === 'capitulo' || ltxt === 'capitulos') { esCap = true; break; }
        }
        // Si no imprime etiquetas el widget pero el titulo dice Capitulo
        if (!esCap && /cap[ií]tulo|cap\.?\s*\d+/i.test(titulo)) {
          esCap = true;
        }

        if (esCap && titulo) {
          res.push({ num: sacarNum(titulo), titulo: titulo, url: url, img: img });
        }
      }
      if (res.length) registrarCapitulos(res);
    }

    // 3. Cargar via fetch (XMLHttpRequest) el feed JSON de Blogger (mas confiable que JSONP)
    function pedirFeedFetch() {
      var rutas = [
        base + '/feeds/posts/default/-/Capitulo?alt=json&max-results=200',
        base + '/feeds/posts/default/-/Cap%C3%ADtulo?alt=json&max-results=200',
        base + '/feeds/posts/default?alt=json&max-results=200'
      ];

      rutas.forEach(function(urlFeed, idx) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', urlFeed, true);
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4 && xhr.status === 200) {
            try {
              var data = JSON.parse(xhr.responseText);
              var entries = (data.feed && data.feed.entry) ? data.feed.entry : [];
              var encontrados = [];
              for (var i = 0; i < entries.length; i++) {
                var e = entries[i];
                var tit = e.title ? e.title.$t : '';
                var cats = e.category || [];
                var tieneEtiqueta = false;
                for (var c = 0; c < cats.length; c++) {
                  var term = limpiar(cats[c].term);
                  if (term === 'capitulo' || term === 'capitulos') { tieneEtiqueta = true; break; }
                }
                // En el feed general (idx === 2), aceptamos los que tengan etiqueta Capitulo o digan Capitulo en el titulo
                if (idx < 2 || tieneEtiqueta || /cap[ií]tulo|cap\.?\s*\d+/i.test(tit)) {
                  var href = '#';
                  if (e.link) {
                    for (var l = 0; l < e.link.length; l++) {
                      if (e.link[l].rel === 'alternate') { href = e.link[l].href; break; }
                    }
                  }
                  var thumb = (e.media$thumbnail && e.media$thumbnail.url)
                    ? e.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/w400/')
                    : '';
                  encontrados.push({ num: sacarNum(tit), titulo: tit, url: href, img: thumb });
                }
              }
              if (encontrados.length) registrarCapitulos(encontrados);
            } catch (err) {}
          }
        };
        xhr.send();
      });
    }

    // 4. Visor de paginas (normal) + pantalla completa en modo tira (todas las imagenes, scroll vertical)
    var urlActual = window.location.pathname;

    function capituloSiguiente() {
      var orden = capitulosActuales.slice().sort(function(a, b) {
        return a.num !== b.num ? a.num - b.num : a.titulo.localeCompare(b.titulo);
      });
      for (var k = 0; k < orden.length; k++) {
        if (new URL(orden[k].url, window.location.href).pathname === urlActual) return orden[k + 1] || null;
      }
      return null;
    }

    function iniciarVisor() {
      var cuerpos = document.querySelectorAll('.post-body');
      for (var i = 0; i < cuerpos.length; i++) {
        var cuerpo = cuerpos[i];
        if (cuerpo.getAttribute('data-eb-done')) continue;

        var imgs = cuerpo.querySelectorAll('img');
        if (!imgs || !imgs.length) continue;

        var paginas = [];
        for (var j = 0; j < imgs.length; j++) {
          var s = imgs[j].getAttribute('src');
          if (s) paginas.push(s);
        }
        if (!paginas.length) continue;

        cuerpo.setAttribute('data-eb-done', '1');

        var box = document.createElement('div');
        box.className = 'eb-reader';

        var scr = document.createElement('div');
        scr.className = 'eb-screen';

        var pic = document.createElement('img');
        pic.src = paginas[0];
        scr.appendChild(pic);

        var bar = document.createElement('div');
        bar.className = 'eb-bar';

        var cnt = document.createElement('span');
        cnt.className = 'eb-count';

        var grp = document.createElement('div');
        grp.className = 'eb-controls';

        var bPrev = document.createElement('button');
        bPrev.type = 'button';
        bPrev.className = 'eb-rbtn eb-nosound';
        bPrev.innerHTML = 'Anterior';

        var bNext = document.createElement('button');
        bNext.type = 'button';
        bNext.className = 'eb-rbtn eb-nosound';
        bNext.innerHTML = 'Siguiente';

        var bFull = document.createElement('button');
        bFull.type = 'button';
        bFull.className = 'eb-rbtn';
        bFull.innerHTML = 'Pantalla completa';

        if (paginas.length > 1) {
          grp.appendChild(bPrev);
          grp.appendChild(bNext);
        }
        grp.appendChild(bFull);

        bar.appendChild(cnt);
        bar.appendChild(grp);

        // Modo tira (solo visible en pantalla completa): imagenes + 2 botones
        var tira = document.createElement('div');
        tira.className = 'eb-strip';
        tira.tabIndex = -1;

        var fsBar = document.createElement('div');
        fsBar.className = 'eb-fsbar';
        var bCap = document.createElement('button');
        bCap.type = 'button';
        bCap.className = 'eb-rbtn';
        bCap.innerHTML = 'Siguiente capítulo';
        var bSalir = document.createElement('button');
        bSalir.type = 'button';
        bSalir.className = 'eb-rbtn';
        bSalir.innerHTML = 'Salir de pantalla completa';
        fsBar.appendChild(bCap);
        fsBar.appendChild(bSalir);

        box.appendChild(scr);
        box.appendChild(bar);
        box.appendChild(tira);
        box.appendChild(fsBar);

        function llenarTira(lista) {
          tira.innerHTML = '';
          for (var n = 0; n < lista.length; n++) {
            var im = document.createElement('img');
            im.src = lista[n];
            im.alt = 'Página ' + (n + 1);
            tira.appendChild(im);
          }
          tira.scrollTop = 0;
        }

        function actualizarBotonCap() {
          var sig = capituloSiguiente();
          bCap.disabled = !sig;
          bCap.innerHTML = sig ? 'Siguiente capítulo' : 'Último capítulo';
        }

        // Cambia de capitulo sin salir de pantalla completa (si falla, navega normal)
        bCap.onclick = function() {
          var sig = capituloSiguiente();
          if (!sig) return;
          var destino = new URL(sig.url, window.location.href);
          bCap.disabled = true;
          fetch(destino.pathname + destino.search)
            .then(function(r) { return r.text(); })
            .then(function(txt) {
              var doc = new DOMParser().parseFromString(txt, 'text/html');
              var nuevas = [];
              var im2 = doc.querySelectorAll('.post-body img');
              for (var m = 0; m < im2.length; m++) {
                var u = im2[m].getAttribute('src');
                if (u) nuevas.push(u);
              }
              if (!nuevas.length) throw new Error('sin imagenes');
              urlActual = destino.pathname;
              llenarTira(nuevas);
              actualizarBotonCap();
            })
            .catch(function() { window.location.href = sig.url; });
        };

        bSalir.onclick = function() {
          if (document.exitFullscreen) document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        };

        var idx = 0;
        function update() {
          pic.src = paginas[idx];
          cnt.innerHTML = paginas.length > 1 ? ('PÁGINA ' + (idx + 1) + ' / ' + paginas.length) : 'PÁGINA ÚNICA';
          bPrev.disabled = (idx === 0);
          bNext.disabled = (idx === paginas.length - 1);
        }

        bPrev.onclick = function() { if (idx > 0) { idx--; update(); } };
        bNext.onclick = function() { if (idx < paginas.length - 1) { idx++; update(); } };
        bFull.onclick = function() {
          var fs = document.fullscreenElement || document.webkitFullscreenElement;
          if (!fs) {
            urlActual = window.location.pathname;
            llenarTira(paginas);
            actualizarBotonCap();
            var p = box.requestFullscreen ? box.requestFullscreen() : (box.webkitRequestFullscreen && box.webkitRequestFullscreen());
            if (p && p.then) p.then(function() { tira.focus(); }, function() {});
          } else {
            bSalir.onclick();
          }
        };

        update();
        cuerpo.innerHTML = '';
        cuerpo.appendChild(box);
      }
    }

    var pB = document.getElementById('eb-btn-prev');
    var nB = document.getElementById('eb-btn-next');
    var tr = document.getElementById('eb-carousel');
    if (pB && tr) pB.onclick = function() { tr.scrollLeft -= 380; };
    if (nB && tr) nB.onclick = function() { tr.scrollLeft += 380; };

    function boot() {
      leerDOM();
      pedirFeedFetch();
      iniciarVisor();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
    setTimeout(iniciarVisor, 500);
  })();
