  (function() {
    var btn = document.getElementById('eb-yt-btn');
    if (btn) {
      btn.onclick = function() {
        window.open(
          'https://youtube.com/playlist?list=PLJHgcTQKhfPY&si=VK0gkvhacfIMEZNi',
          'expboosters_musica',
          'width=360,height=240,resizable=yes,scrollbars=yes'
        );
      };
    }
  })();
