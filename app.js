/* ==========================================================================
   APP — navigation, scroll effects, gallery, filters, quiz, newsletter
   ========================================================================== */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Mobile menu
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menuToggle');
  var navLinks = document.getElementById('navLinks');

  function closeMenu() {
    navLinks.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', function () {
      var isOpen = navLinks.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
  }

  /* ------------------------------------------------------------------------
     2. Scroll effects: navbar state and hero parallax
     ------------------------------------------------------------------------ */
  var navbar = document.getElementById('navbar');
  var parallaxBanner = document.querySelector('.feature-banner');
  var ticking = false;

  function onScroll() {
    var scrollY = window.scrollY;

    document.documentElement.style.setProperty('--scroll-y', scrollY + 'px');

    if (navbar) {
      navbar.classList.toggle('is-scrolled', scrollY > 50);
    }

    if (parallaxBanner) {
      var rect = parallaxBanner.getBoundingClientRect();
      var total = window.innerHeight + rect.height;
      var progress = (window.innerHeight - rect.top) / total;
      progress = Math.min(1, Math.max(0, progress));
      parallaxBanner.style.setProperty('--p', progress.toFixed(3));
    }

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  onScroll();

  /* ------------------------------------------------------------------------
     3. Reveal on scroll
     ------------------------------------------------------------------------ */
  var revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     4. Gallery slideshow — continuous flavor rotation
     ------------------------------------------------------------------------ */
  var galleryStage = document.getElementById('galleryStage');

  if (galleryStage) {
    var slides = Array.prototype.slice.call(galleryStage.querySelectorAll('.gallery-slide'));
    var dotsWrap = document.getElementById('galleryDots');
    var caption = document.getElementById('galleryCaption');
    var nameEl = document.getElementById('galleryName');
    var tagEl = document.getElementById('galleryTag');
    var noteEl = document.getElementById('galleryNote');
    var prevBtn = document.getElementById('galleryPrev');
    var nextBtn = document.getElementById('galleryNext');
    var total = slides.length;
    var index = 0;
    var timer = null;
    var ROTATE_MS = 2800;

    // Build one dot per bag.
    var dots = slides.map(function (slide, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'gallery-dot';
      dot.setAttribute('aria-label', 'Show ' + slide.getAttribute('data-flavor'));
      dot.addEventListener('click', function () {
        goTo(i);
        restart();
      });
      dotsWrap.appendChild(dot);
      return dot;
    });

    function render() {
      slides.forEach(function (slide, i) {
        var offset = i - index;

        // Wrap to the shortest way round so the loop never jumps.
        if (offset > total / 2) { offset -= total; }
        if (offset < -total / 2) { offset += total; }

        slide.setAttribute('data-pos', String(offset));
        slide.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
      });

      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === index);
      });

      var active = slides[index];
      nameEl.textContent = active.getAttribute('data-flavor');
      tagEl.textContent = active.getAttribute('data-tag');
      noteEl.textContent = active.getAttribute('data-note');

      caption.classList.remove('is-pop');
      // Force the animation to play again on every change.
      void caption.offsetWidth;
      caption.classList.add('is-pop');
    }

    function goTo(i) {
      index = (i % total + total) % total;
      render();
    }

    function next() { goTo(index + 1); }
    function prev() { goTo(index - 1); }

    function start() {
      if (reduceMotion || timer) { return; }
      timer = window.setInterval(next, ROTATE_MS);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function restart() {
      stop();
      start();
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () { next(); restart(); });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () { prev(); restart(); });
    }

    // Pause while the visitor looks at a bag.
    var frame = document.getElementById('galleryFrame');
    if (frame) {
      frame.addEventListener('mouseenter', stop);
      frame.addEventListener('mouseleave', start);
      frame.addEventListener('focusin', stop);
      frame.addEventListener('focusout', start);
    }

    // Swipe on touch screens.
    var touchStartX = null;

    galleryStage.addEventListener('touchstart', function (event) {
      touchStartX = event.changedTouches[0].clientX;
      stop();
    }, { passive: true });

    galleryStage.addEventListener('touchend', function (event) {
      if (touchStartX === null) { return; }
      var delta = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;

      if (Math.abs(delta) > 40) {
        if (delta < 0) { next(); } else { prev(); }
      }
      start();
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });

    render();
    start();
  }

  /* ------------------------------------------------------------------------
     5. Flavor filters
     ------------------------------------------------------------------------ */
  var filterButtons = document.querySelectorAll('.filter-btn');
  var flavorCards = document.querySelectorAll('.flavor-card');

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var filter = button.getAttribute('data-filter');

      filterButtons.forEach(function (other) {
        var isCurrent = other === button;
        other.classList.toggle('is-active', isCurrent);
        other.setAttribute('aria-pressed', String(isCurrent));
      });

      flavorCards.forEach(function (card) {
        var match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  /* ------------------------------------------------------------------------
     6. Flavor personality quiz
     ------------------------------------------------------------------------ */
  var quizData = [
    {
      question: 'How do you handle heat?',
      options: [
        { text: 'Flame Hashira! Give me maximum fire!', type: 'spicy' },
        { text: 'A sweet balance with a subtle bite', type: 'sweet-heat' },
        { text: 'Mellow and aromatic, no burn please', type: 'savory' },
        { text: 'Creamy, smooth, and mild', type: 'cheese' }
      ]
    },
    {
      question: 'Your ideal anime adventure setting?',
      options: [
        { text: 'A bustling nighttime neon food market', type: 'spicy' },
        { text: 'A cozy countryside cottage retreat', type: 'savory' },
        { text: 'A high-stakes martial arts arena', type: 'sweet-heat' },
        { text: 'A magical bakery with cheese pulls', type: 'cheese' }
      ]
    },
    {
      question: 'Pick your snack superpower trait:',
      options: [
        { text: 'Zesty and explosive intensity', type: 'spicy' },
        { text: 'Tangy, smoky, and complex', type: 'sweet-heat' },
        { text: 'Herbaceous, garden-fresh crunch', type: 'savory' },
        { text: 'Rich, deep, aged cheesy goodness', type: 'cheese' }
      ]
    }
  ];

  var flavorOutcomes = {
    spicy: {
      name: 'Jalapeño / Buffalo',
      desc: 'You crave explosive, main-character heat and sharp intensity. Jalapeño or fiery Buffalo is your match.',
      img: 'assets/images/jalapeno.png'
    },
    'sweet-heat': {
      name: 'Hot Honey / Cajun',
      desc: 'You love complex contrasts: sweet clover charm with a sudden stinging counter-attack. Hot Honey is your match.',
      img: 'assets/images/hothoney.png'
    },
    savory: {
      name: 'Garlic & Herbs / Onion',
      desc: 'You value deep culinary craft, aromatic herbs and savory tactics. Garlic & Herbs is your match.',
      img: 'assets/images/garlicherbs.png'
    },
    cheese: {
      name: 'Cheddar / Parmesan',
      desc: 'You are smooth, comforting and deeply satisfying: pure aged golden cheese energy. Cheddar is your match.',
      img: 'assets/images/cheddar.png'
    }
  };

  var quizContent = document.getElementById('quizContent');
  var quizResult = document.getElementById('quizResult');
  var quizQuestion = document.getElementById('quizQuestion');
  var quizOptions = document.getElementById('quizOptions');
  var quizProgress = document.getElementById('quizProgress');
  var resultImg = document.getElementById('resultImg');
  var resultName = document.getElementById('resultName');
  var resultDesc = document.getElementById('resultDesc');
  var retakeBtn = document.getElementById('quizRetake');
  var currentQuestion = 0;
  var scores = { spicy: 0, 'sweet-heat': 0, savory: 0, cheese: 0 };

  function loadQuestion() {
    var data = quizData[currentQuestion];
    var progress = ((currentQuestion + 1) / quizData.length) * 100;

    quizProgress.style.width = progress + '%';
    quizQuestion.textContent = data.question;
    quizOptions.innerHTML = '';

    data.options.forEach(function (option) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-opt-btn';
      button.innerHTML = '<i class="fa-solid fa-star quiz-opt-icon" aria-hidden="true"></i><span></span>';
      button.querySelector('span').textContent = option.text;
      button.addEventListener('click', function () {
        selectOption(option.type);
      });
      quizOptions.appendChild(button);
    });
  }

  function selectOption(type) {
    scores[type] += 1;
    currentQuestion += 1;

    if (currentQuestion < quizData.length) {
      loadQuestion();
    } else {
      showResult();
    }
  }

  function showResult() {
    var best = 'sweet-heat';
    var bestScore = -1;

    Object.keys(scores).forEach(function (type) {
      if (scores[type] > bestScore) {
        bestScore = scores[type];
        best = type;
      }
    });

    var match = flavorOutcomes[best];

    resultImg.setAttribute('src', match.img);
    resultImg.setAttribute('alt', match.name + ' bag');
    resultName.textContent = match.name;
    resultDesc.textContent = match.desc;

    quizContent.style.display = 'none';
    quizResult.classList.add('is-shown');
    quizProgress.style.width = '100%';
  }

  function resetQuiz() {
    currentQuestion = 0;
    scores = { spicy: 0, 'sweet-heat': 0, savory: 0, cheese: 0 };
    quizContent.style.display = 'block';
    quizResult.classList.remove('is-shown');
    loadQuestion();
  }

  if (quizOptions) {
    loadQuestion();
  }

  if (retakeBtn) {
    retakeBtn.addEventListener('click', resetQuiz);
  }

  /* ------------------------------------------------------------------------
     7. Newsletter
     ------------------------------------------------------------------------ */
  var newsletterForm = document.getElementById('newsletterForm');
  var newsletterMessage = document.getElementById('newsletterMessage');

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      newsletterMessage.textContent = 'Welcome to the Crunch Club! Check your inbox for exclusive drops.';
      newsletterForm.reset();
    });
  }

  /* ------------------------------------------------------------------------
     8. Active nav link on scroll
     ------------------------------------------------------------------------ */
  var sections = document.querySelectorAll('section[id]');
  var navAnchors = document.querySelectorAll('.nav-link');

  if ('IntersectionObserver' in window && sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }

        navAnchors.forEach(function (anchor) {
          anchor.classList.toggle(
            'is-active',
            anchor.getAttribute('href') === '#' + entry.target.id
          );
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  }
})();
