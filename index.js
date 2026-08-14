/**
 * Musée de Songmu - 18th Century Interactive Exhibition JavaScript
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const body = document.body;
  const artworkFrameContainer = document.getElementById('artworkFrameContainer');
  const artworkImg = document.getElementById('artworkImg');
  const magnifierLoupe = document.getElementById('magnifierLoupe');

  // Audio Guide Elements
  const audioPlayer = document.getElementById('audioPlayer');
  const btnAudioGuide = document.getElementById('btnAudioGuide');
  const plaquePlayAudio = document.getElementById('plaquePlayAudio');
  const audioPlayPause = document.getElementById('audioPlayPause');
  const btnCloseAudio = document.getElementById('btnCloseAudio');
  const progressBarFill = document.getElementById('progressBarFill');
  const timeCurr = document.getElementById('timeCurr');
  const btnToggleTranscript = document.getElementById('btnToggleTranscript');
  const transcriptPanel = document.getElementById('transcriptPanel');

  // Curator Drawer Elements
  const curatorDrawer = document.getElementById('curatorDrawer');
  const btnCurator = document.getElementById('btnCurator');
  const plaqueOpenDetails = document.getElementById('plaqueOpenDetails');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');
  const drawerOverlay = document.getElementById('drawerOverlay');

  // Lightbox Modal Elements
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxOverlay = document.getElementById('lightboxOverlay');
  const plaqueOpenZoom = document.getElementById('plaqueOpenZoom');
  const btnCloseLightbox = document.getElementById('btnCloseLightbox');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnResetZoom = document.getElementById('btnResetZoom');
  const lightboxViewport = document.getElementById('lightboxViewport');
  const lightboxImgWrapper = document.getElementById('lightboxImgWrapper');

  // Guestbook Modal Elements
  const guestbookModal = document.getElementById('guestbookModal');
  const btnGuestbook = document.getElementById('btnGuestbook');
  const btnCloseGuestbook = document.getElementById('btnCloseGuestbook');
  const guestbookForm = document.getElementById('guestbookForm');
  const guestbookList = document.getElementById('guestbookList');
  const guestbookCount = document.getElementById('guestbookCount');
  const starRating = document.getElementById('starRating');

  // State Variables
  let isAudioPlaying = false;
  let audioTimer = null;
  let audioElapsed = 0;
  const audioTotalDuration = 90; // 90 seconds
  let synthUtterance = null;

  let zoomScale = 1;
  let isDragging = false;
  let startX = 0, startY = 0, translateX = 0, translateY = 0;

  let selectedRating = 5;

  /* ==========================================================================
     1. Wall Texture & Lighting Theme Controls
     ========================================================================== */

  const themeChips = document.querySelectorAll('.theme-chip');
  themeChips.forEach(chip => {
    chip.addEventListener('click', () => {
      themeChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const wallTheme = chip.dataset.wall;
      body.classList.remove('wall-burgundy', 'wall-olive', 'wall-wood', 'wall-slate');
      body.classList.add(wallTheme);
    });
  });

  const lightChips = document.querySelectorAll('.light-chip');
  lightChips.forEach(chip => {
    chip.addEventListener('click', () => {
      lightChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const lightTheme = chip.dataset.light;
      body.classList.remove('light-warm', 'light-candle', 'light-cool', 'light-dramatic');
      body.classList.add(lightTheme);
    });
  });

  /* ==========================================================================
     2. 3D Parallax Tilt & Interactive Magnifier Loupe
     ========================================================================== */

  // Setup loupe background image src
  magnifierLoupe.style.backgroundImage = `url('${artworkImg.src}')`;

  artworkFrameContainer.addEventListener('mousemove', (e) => {
    const rect = artworkFrameContainer.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Calculate normalized percentage (0 to 1)
    const xPct = (x / rect.width) * 100;
    const yPct = (y / rect.height) * 100;

    // 3D Parallax Tilt calculation
    const tiltX = (y / rect.height - 0.5) * -12; // deg
    const tiltY = (x / rect.width - 0.5) * 12; // deg

    artworkFrameContainer.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)`;

    // Position Magnifier Loupe
    magnifierLoupe.style.display = 'block';
    magnifierLoupe.style.left = `${x - 80}px`;
    magnifierLoupe.style.top = `${y - 80}px`;
    magnifierLoupe.style.backgroundPosition = `${xPct}% ${yPct}%`;
    magnifierLoupe.style.backgroundSize = `${rect.width * 2.8}px ${rect.height * 2.8}px`;
  });

  artworkFrameContainer.addEventListener('mouseleave', () => {
    artworkFrameContainer.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    magnifierLoupe.style.display = 'none';
  });

  // Clicking artwork opens Lightbox
  artworkFrameContainer.addEventListener('click', () => {
    openLightbox();
  });

  /* ==========================================================================
     4. Docent Audio Guide & Web Speech Synthesizer
     ========================================================================== */

  function startAudioGuide() {
    audioPlayer.classList.add('active');
    btnAudioGuide.classList.add('active');

    if (!isAudioPlaying) {
      playAudioDocent();
    }
  }

  function playAudioDocent() {
    isAudioPlaying = true;
    audioPlayPause.innerHTML = '<i class="fa-solid fa-pause"></i>';

    // Speech Synthesizer narration
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // stop any current speech
      const text = document.getElementById('transcriptText').innerText;
      synthUtterance = new SpeechSynthesisUtterance(text);
      synthUtterance.lang = 'ko-KR';
      synthUtterance.rate = 0.92; // Slightly slow docent tone
      synthUtterance.pitch = 1.0;
      
      // Try to find a warm Korean voice
      const voices = window.speechSynthesis.getVoices();
      const koVoice = voices.find(v => v.lang.includes('ko'));
      if (koVoice) synthUtterance.voice = koVoice;

      window.speechSynthesis.speak(synthUtterance);
    }

    // Audio progress bar timer
    clearInterval(audioTimer);
    audioTimer = setInterval(() => {
      audioElapsed++;
      if (audioElapsed > audioTotalDuration) {
        pauseAudioDocent();
        audioElapsed = 0;
      }
      updateAudioProgress();
    }, 1000);
  }

  function pauseAudioDocent() {
    isAudioPlaying = false;
    audioPlayPause.innerHTML = '<i class="fa-solid fa-play"></i>';
    clearInterval(audioTimer);

    if ('speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
  }

  function updateAudioProgress() {
    const pct = (audioElapsed / audioTotalDuration) * 100;
    progressBarFill.style.width = `${pct}%`;

    const mins = Math.floor(audioElapsed / 60);
    const secs = audioElapsed % 60;
    timeCurr.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  btnAudioGuide.addEventListener('click', startAudioGuide);
  plaquePlayAudio.addEventListener('click', startAudioGuide);

  audioPlayPause.addEventListener('click', () => {
    if (isAudioPlaying) {
      pauseAudioDocent();
    } else {
      if ('speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        isAudioPlaying = true;
        audioPlayPause.innerHTML = '<i class="fa-solid fa-pause"></i>';
      } else {
        playAudioDocent();
      }
    }
  });

  btnCloseAudio.addEventListener('click', () => {
    pauseAudioDocent();
    audioPlayer.classList.remove('active');
    btnAudioGuide.classList.remove('active');
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  btnToggleTranscript.addEventListener('click', () => {
    transcriptPanel.classList.toggle('hidden');
  });

  /* ==========================================================================
     5. Curator Notes Drawer
     ========================================================================== */

  function openCuratorDrawer() {
    curatorDrawer.classList.add('active');
    curatorDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeCuratorDrawer() {
    curatorDrawer.classList.remove('active');
    curatorDrawer.setAttribute('aria-hidden', 'true');
  }

  btnCurator.addEventListener('click', openCuratorDrawer);
  plaqueOpenDetails.addEventListener('click', openCuratorDrawer);
  btnCloseDrawer.addEventListener('click', closeCuratorDrawer);
  drawerOverlay.addEventListener('click', closeCuratorDrawer);

  /* ==========================================================================
     6. Full Resolution Lightbox Modal & Zooming Controls
     ========================================================================== */

  function openLightbox() {
    lightboxModal.classList.add('active');
    lightboxModal.setAttribute('aria-hidden', 'false');
    resetZoom();
  }

  function closeLightbox() {
    lightboxModal.classList.remove('active');
    lightboxModal.setAttribute('aria-hidden', 'true');
  }

  function updateZoomTransform() {
    lightboxImgWrapper.style.transform = `translate(${translateX}px, ${translateY}px) scale(${zoomScale})`;
  }

  function resetZoom() {
    zoomScale = 1;
    translateX = 0;
    translateY = 0;
    updateZoomTransform();
  }

  plaqueOpenZoom.addEventListener('click', openLightbox);
  btnCloseLightbox.addEventListener('click', closeLightbox);
  lightboxOverlay.addEventListener('click', closeLightbox);

  btnZoomIn.addEventListener('click', () => {
    if (zoomScale < 3.5) {
      zoomScale += 0.4;
      updateZoomTransform();
    }
  });

  btnZoomOut.addEventListener('click', () => {
    if (zoomScale > 0.8) {
      zoomScale -= 0.3;
      updateZoomTransform();
    }
  });

  btnResetZoom.addEventListener('click', resetZoom);

  // Mousewheel zoom inside viewport
  lightboxViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      if (zoomScale < 3.5) zoomScale += 0.2;
    } else {
      if (zoomScale > 0.8) zoomScale -= 0.2;
    }
    updateZoomTransform();
  }, { passive: false });

  // Prevent native image dragging ghost effect
  const lightboxImg = document.getElementById('lightboxImg');
  if (lightboxImg) {
    lightboxImg.addEventListener('dragstart', (e) => e.preventDefault());
  }

  // Pan / Drag lightbox image
  lightboxViewport.addEventListener('mousedown', (e) => {
    e.preventDefault(); // Prevent browser text/image selection
    isDragging = true;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    updateZoomTransform();
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });

  // ESC Key listener
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeCuratorDrawer();
      closeGuestbook();
    }
  });

  /* ==========================================================================
     7. Visitor Guestbook Modal & LocalStorage State
     ========================================================================== */

  const defaultReviews = [
    { name: '박지원 (미술사학자)', rating: 5, date: '2026.08.12', comment: '프레임의 조각 섬세함과 음영의 깊이가 정말 뛰어납니다. 18세기 프랑스 화풍이 고스란히 살아있네요.' },
    { name: 'Isabelle Moreau', rating: 5, date: '2026.08.14', comment: 'Magnifique cadre 복원 상태가 놀랍습니다. 실물로 조명 받으니 벽면과 너무 잘 어울립니다.' },
    { name: '김태윤', rating: 5, date: '2026.08.15', comment: '도슨트 설명 덕분에 18세기 루이 16세 양식 액자라는 점을 깊이 이해할 수 있었습니다.' }
  ];

  function openGuestbook() {
    guestbookModal.classList.add('active');
    guestbookModal.setAttribute('aria-hidden', 'false');
    renderGuestbook();
  }

  function closeGuestbook() {
    guestbookModal.classList.remove('active');
    guestbookModal.setAttribute('aria-hidden', 'true');
  }

  btnGuestbook.addEventListener('click', openGuestbook);
  btnCloseGuestbook.addEventListener('click', closeGuestbook);

  // Star Rating Click Event
  starRating.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
      selectedRating = parseInt(star.dataset.star);
      starRating.querySelectorAll('span').forEach((s, idx) => {
        if (idx < selectedRating) s.classList.add('active');
        else s.classList.remove('active');
      });
    });
  });

  function getStoredReviews() {
    const data = localStorage.getItem('songmu_guestbook');
    return data ? JSON.parse(data) : defaultReviews;
  }

  function renderGuestbook() {
    const reviews = getStoredReviews();
    guestbookCount.innerText = reviews.length;
    guestbookList.innerHTML = '';

    reviews.forEach(item => {
      const starsHtml = '<i class="fa-solid fa-star" style="color:var(--gold-primary)"></i>'.repeat(item.rating);
      const div = document.createElement('div');
      div.className = 'guestbook-item';
      div.innerHTML = `
        <div class="item-top">
          <span class="item-author">${escapeHtml(item.name)} ${starsHtml}</span>
          <span class="item-date">${item.date}</span>
        </div>
        <div class="item-comment">${escapeHtml(item.comment)}</div>
      `;
      guestbookList.appendChild(div);
    });
  }

  guestbookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('visitorName');
    const commentInput = document.getElementById('visitorComment');

    const newReview = {
      name: nameInput.value.trim() || '익명의 관람객',
      rating: selectedRating,
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      comment: commentInput.value.trim()
    };

    const reviews = getStoredReviews();
    reviews.unshift(newReview);
    localStorage.setItem('songmu_guestbook', JSON.stringify(reviews));

    nameInput.value = '';
    commentInput.value = '';
    renderGuestbook();
  });

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
  }
});
