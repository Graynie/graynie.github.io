
(() => {
    'use strict';

    function initMotionGraphics() {
        const room = document.getElementById('mg-gallery');

        if (!room || room.dataset.initialized) return;

        const scene = document.getElementById('mg-scene');
        const panel = room.closest('.pf-panel');

        if (!scene || !panel) {
            console.warn('Motion Graphics: no se encontró la escena o el panel.');
            return;
        }

        room.dataset.initialized = 'true';

        const path = new URL(
            './assets/portfolio/motion-graphics/scene/',
            document.baseURI
        ).href;

        const screens = [...room.querySelectorAll('.mg-screen')];
        const playlistContainer = room.querySelector('.mg-playlist');
        const lamp = room.querySelector('.mg-lamp-toggle');

        const reduced = matchMedia('(prefers-reduced-motion: reduce)');

        let loaded = false;
        let active = 0;
        let lampEnabled = true;
        let flickerTimer = null;
        let previousScrollState = false;

        let tvPlayer = null;
        let tvHost = null;
        let tvGeneration = 0;
        let tvResumeTime = 0;
        let tvIndex = 0;
        let tvInViewport = false;
        let tvApiTimer = null;

        let focusMode = false;

        /* =========================================
           PROYECTOS DE MOTION GRAPHICS
           Para añadir proyectos, agrega objetos aquí.
        ========================================= */

        const projects = [
            {
                title: 'Severance Intro Animation',
                youtube: '134WaSyisvo'
            },
            {
                title: '"2D Character Animation"',
                youtube: 'bw-mfDFLkdw'
            },
            {
                title: 'Bubbleman walking Animation',
                youtube: 'b-bBDrVXzIU'
            },
            {
                title: 'Dinamics 2D Animation',
                youtube: 'bCZtf1zbJO8'
            },
            {
                title: 'Animated Project Trailer',
                youtube: 'XB1xkXNIExk'
            }
        ];

        /* =========================================
           ELEMENTOS DEL REPRODUCTOR MODAL
        ========================================= */

        const modal = document.getElementById('mg-lightbox');
        const videoPlayer = document.getElementById('mg-video-player');
        const modalClose = document.getElementById('mg-modal-close');
        const modalTitle = document.getElementById('mg-modal-title');
        const modalChannel = document.getElementById('mg-modal-channel');
        const modalCounter = document.getElementById('mg-modal-counter');

        const modalReady = Boolean(
            modal &&
            videoPlayer &&
            modalClose &&
            modalTitle &&
            modalChannel &&
            modalCounter &&
            typeof modal.showModal === 'function'
        );

        if (!modalReady) {
            console.warn(
                'Motion Graphics: faltan elementos del reproductor modal.'
            );
        }

        /* =========================================
           CREAR BOTÓN PARA VOLVER A LA HABITACIÓN
        ========================================= */

        let backButton = document.getElementById('mg-back-room');

        if (!backButton) {
            backButton = document.createElement('button');
            backButton.id = 'mg-back-room';
            backButton.className = 'mg-back-room';
            backButton.type = 'button';
            backButton.textContent = '← VOLVER A LA HABITACIÓN';
            backButton.hidden = true;

            const intro = room.querySelector('.mg-intro');

            if (intro) {
                intro.appendChild(backButton);
            } else {
                room.appendChild(backButton);
            }
        }

        /* =========================================
           GENERAR PLAYLIST AUTOMÁTICAMENTE
        ========================================= */

        const playlist = [];

        function renderPlaylist() {
            if (!playlistContainer) return;

            playlistContainer.innerHTML = '';
            playlist.length = 0;

            projects.forEach((project, index) => {
                const button = document.createElement('button');

                button.type = 'button';
                button.dataset.index = String(index);
                button.setAttribute('aria-pressed', 'false');

                const number = document.createElement('span');
                number.textContent =
                    `${String(index + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;

                const title = document.createElement('span');
                title.textContent = project.title;

                button.append(number, title);

                button.addEventListener('click', () => {
                    enterFocusMode(index);
                });

                playlistContainer.appendChild(button);
                playlist.push(button);
            });
        }

        renderPlaylist();

        /* =========================================
           VISIBILIDAD DE LA GALERÍA
        ========================================= */

        function isVisible() {
            return (
                !panel.hidden &&
                room.getClientRects().length > 0 &&
                !document.hidden
            );
        }

        /* =========================================
           CARGA DE RECURSOS
        ========================================= */

function mountScreenGifs() {
            screens.forEach((screen, index) => {
                if (screen.querySelector('.mg-screen-gif')) return;

                const gif = document.createElement('img');
                const num = String(index + 1).padStart(2, '0');

                gif.className = 'mg-screen-gif';
                gif.alt = '';
                gif.setAttribute('aria-hidden', 'true');
                gif.loading = 'lazy';
                gif.decoding = 'async';
                gif.dataset.gifFile = `thumbnail_${num}.gif`;

                gif.addEventListener('error', () => {
                    console.warn(
                        'Motion Graphics: GIF de pantalla no encontrado',
                        gif.src
                    );
                    gif.remove();
                }, { once: true });

                screen.prepend(gif);
            });
        }

        function activate() {
            if (loaded || !isVisible()) return;

            loaded = true;

            scene.style.backgroundImage = `url("${path}room.png")`;

            mountScreenGifs();

            room.querySelectorAll('[data-file]').forEach(img => {
                img.addEventListener('error', () => {
                    console.warn(
                        'Motion Graphics: recurso no encontrado',
                        img.src
                    );
                }, { once: true });

                img.src = path + img.dataset.file;
            });

            room.querySelectorAll('[data-gif-file]').forEach(gif => {
                gif.src = path + gif.dataset.gifFile;
            });

            setLamp(lampEnabled);

            window.ScrollTrigger?.refresh?.();
        }

        /* =========================================
           LÁMPARA
        ========================================= */

        function setLamp(value) {
            const lit = Boolean(value);

            scene.classList.toggle('is-lit', lit);

            lamp?.setAttribute(
                'aria-pressed',
                String(lampEnabled)
            );
        }

        function stopFlicker() {
            clearTimeout(flickerTimer);
            flickerTimer = null;
        }

        function startFlicker() {
            stopFlicker();

            if (
                !loaded ||
                !lampEnabled ||
                !isVisible() ||
                reduced.matches ||
                modal?.open
            ) return;

            const delay = 7000 + Math.random() * 13000;

            flickerTimer = setTimeout(() => {
                if (
                    !lampEnabled ||
                    !isVisible() ||
                    reduced.matches ||
                    modal?.open
                ) return;

                const sequence = [
                    [false, 140],
                    [true, 220],
                    [false, 180],
                    [true, 350],
                    [false, 160],
                    [true, 0]
                ];

                let step = 0;

                function nextFlicker() {
                    if (
                        !lampEnabled ||
                        !isVisible() ||
                        reduced.matches ||
                        modal?.open
                    ) {
                        setLamp(lampEnabled);
                        return;
                    }

                    if (step >= sequence.length) {
                        setLamp(true);
                        startFlicker();
                        return;
                    }

                    const [state, duration] = sequence[step];

                    setLamp(state);
                    step++;

                    flickerTimer = setTimeout(
                        nextFlicker,
                        duration
                    );
                }

                nextFlicker();
            }, delay);
        }

        lamp?.addEventListener('click', () => {
            lampEnabled = !lampEnabled;

            stopFlicker();
            setLamp(lampEnabled);

            if (lampEnabled) {
                startFlicker();
            }
        });

        /* =========================================
           SELECCIÓN DE PROYECTOS
        ========================================= */

        function select(index) {
            if (!projects.length) return;

            active = (
                (index % projects.length) +
                projects.length
            ) % projects.length;

            playlist.forEach((button, i) => {
                const selected = i === active;

                button.classList.toggle('is-active', selected);

                button.setAttribute(
                    'aria-pressed',
                    String(selected)
                );
            });

            const selectedScreen = focusMode
                ? 0
                : active % screens.length;

            screens.forEach((screen, i) => {
                const selected = i === selectedScreen;

                screen.classList.toggle('is-active', selected);

                screen.setAttribute(
                    'aria-pressed',
                    String(selected)
                );
            });

            const channel = document.getElementById('mg-channel');

            if (channel) {
                channel.textContent =
                    `CH ${String(active + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
            }
        }

        /* =========================================
           MODO AMPLIADO
        ========================================= */

        function enterFocusMode(index) {
            const project = projects[index];

            if (!project) return;

            saveTVPosition();

            if (tvIndex !== index) {
                tvResumeTime = 0;
            }

            focusMode = true;

            room.classList.add('is-focus-mode');

            backButton.hidden = false;

            select(index);

            tvIndex = index;

            stopTV();
            syncTVPlayback();
        }

        function exitFocusMode() {
            focusMode = false;

            room.classList.remove('is-focus-mode');

            backButton.hidden = true;

            saveTVPosition();
            stopTV();

            tvResumeTime = 0;

            select(active);
        }

        backButton.addEventListener('click', exitFocusMode);

        /* =========================================
           DETENER REPRODUCTOR DEL TELEVISOR
        ========================================= */

        function stopTV() {
            tvGeneration++;

            clearTimeout(tvApiTimer);
            tvApiTimer = null;

            if (tvPlayer) {
                try {
                    tvPlayer.destroy();
                } catch (error) {
                    console.warn(error);
                }

                tvPlayer = null;
            }

            tvHost?.remove();
            tvHost = null;

            screens.forEach(screen => {
                screen.classList.remove('is-playing');
            });
        }

        /* =========================================
           COMPROBAR DISPONIBILIDAD
        ========================================= */

        function canPlayTV() {
            return (
                focusMode &&
                isVisible() &&
                tvInViewport &&
                !modal?.open &&
                !reduced.matches
            );
        }

/* =========================================
           REPRODUCIR VIDEO EN TELEVISOR INDEPENDIENTE
        ========================================= */

function playTV(index, startTime = 0) {
            stopTV();

            if (!canPlayTV()) return;

            const project = projects[index];
            const focusScreen = room.querySelector('.mg-focus-tv .mg-focus-screen');

            if (!project?.youtube || !focusScreen) {
                if (!focusScreen) {
                    console.warn('Motion Graphics: no se encontró .mg-focus-tv .mg-focus-screen.');
                }
                return;
            }

            tvIndex = index;

            select(index);

            if (!window.YT?.Player) {
                tvApiTimer = setTimeout(() => {
                    playTV(index, startTime);
                }, 500);

                return;
            }

            const generation = tvGeneration;

            focusScreen.querySelectorAll('.mg-tv-player').forEach(el => el.remove());

            const host = document.createElement('div');
            host.className = 'mg-tv-player';
            host.style.position = 'absolute';
            host.style.inset = '0';
            host.style.width = '100%';
            host.style.height = '100%';
            host.style.zIndex = '1';

            const playerElement = document.createElement('div');
            playerElement.style.position = 'absolute';
            playerElement.style.inset = '0';
            playerElement.style.width = '100%';
            playerElement.style.height = '100%';

            host.appendChild(playerElement);
            focusScreen.appendChild(host);

            tvHost = host;

            tvPlayer = new YT.Player(playerElement, {
                videoId: project.youtube,

                width: '100%',
                height: '100%',

                playerVars: {
                    autoplay: 1,
                    mute: 1,
                    controls: 0,
                    playsinline: 1,
                    rel: 0,
                    disablekb: 1,
                    fs: 0,
                    iv_load_policy: 3,
                    start: Math.floor(startTime)
                },

                events: {
                    onReady: event => {
                        if (generation !== tvGeneration) return;

                        if (!canPlayTV()) {
                            stopTV();
                            return;
                        }

                        const iframe = event.target.getIframe?.();
                        if (iframe) {
                            iframe.style.width = '100%';
                            iframe.style.height = '100%';
                            iframe.style.border = '0';
                            iframe.style.display = 'block';
                        }

                        event.target.mute();
                        event.target.playVideo();
                    },

                    onStateChange: event => {
                        if (generation !== tvGeneration) return;

                        if (
                            event.data === YT.PlayerState.ENDED &&
                            canPlayTV()
                        ) {
                            const next = (index + 1) % projects.length;

                            tvResumeTime = 0;

                            playTV(next);
                        }
                    },

                    onError: event => {
                        if (generation !== tvGeneration) return;

                        console.warn(
                            'Motion Graphics: error de YouTube',
                            event.data
                        );

                        stopTV();
                    }
                }
            });
        }

        /* =========================================
           GUARDAR POSICIÓN DE REPRODUCCIÓN
        ========================================= */

        function saveTVPosition() {
            if (tvPlayer?.getCurrentTime) {
                try {
                    tvResumeTime =
                        tvPlayer.getCurrentTime() || 0;
                } catch (error) {
                    console.warn(error);
                }
            }
        }

        /* =========================================
           SINCRONIZAR REPRODUCCIÓN
        ========================================= */

        function syncTVPlayback() {
            if (!canPlayTV()) {
                saveTVPosition();
                stopTV();
                return;
            }

            if (!tvPlayer && !tvApiTimer) {
                playTV(tvIndex, tvResumeTime);
            }
        }

        /* =========================================
           ABRIR REPRODUCTOR MODAL
           Se conserva para los televisores físicos.
        ========================================= */

        function openVideo(index) {
            const project = projects[index];

            if (!project || !modalReady) return;

            saveTVPosition();

            if (tvIndex !== index) {
                tvResumeTime = 0;
            }

            tvIndex = index;

            stopTV();
            select(index);

            const number = String(index + 1).padStart(2, '0');
            const total = String(projects.length).padStart(2, '0');

            modalTitle.textContent = project.title;

            modalChannel.textContent =
                `MOTION GRAPHICS / CH ${number}`;

            modalCounter.textContent =
                `${number} / ${total}`;

            videoPlayer.title = project.title;

            videoPlayer.src =
                `https://www.youtube-nocookie.com/embed/${project.youtube}?autoplay=1&rel=0&playsinline=1`;

            stopFlicker();
            setLamp(lampEnabled);

            if (!modal.open) {
                modal.showModal();

                const smoother =
                    window.ScrollSmoother?.get?.();

                if (smoother) {
                    previousScrollState = smoother.paused();
                    smoother.paused(true);
                }
            }
        }

        function closeVideo() {
            if (modal?.open) {
                modal.close();
            }
        }

        /* =========================================
           EVENTOS DEL MODAL
        ========================================= */

        if (modalReady) {
            modalClose.addEventListener('click', closeVideo);

            modal.addEventListener('close', () => {
                videoPlayer.src = 'about:blank';

                window.ScrollSmoother
                    ?.get?.()
                    ?.paused(previousScrollState);

                startFlicker();
                syncTVPlayback();
            });

            modal.addEventListener('click', e => {
                if (e.target !== modal) return;

                const rect = modal.getBoundingClientRect();

                const outside = (
                    e.clientX < rect.left ||
                    e.clientX > rect.right ||
                    e.clientY < rect.top ||
                    e.clientY > rect.bottom
                );

                if (outside) {
                    closeVideo();
                }
            });
        }

        /* =========================================
           INTERACCIÓN CON LOS TELEVISORES FÍSICOS
        ========================================= */

        screens.forEach((screen, index) => {
            screen.addEventListener('click', () => {
                openVideo(index % projects.length);
            });
        });

        /* =========================================
           MOVIMIENTO DE LA PLANTA
        ========================================= */

        scene.addEventListener('pointermove', e => {
            if (
                reduced.matches ||
                e.pointerType === 'touch'
            ) return;

            const rect = scene.getBoundingClientRect();

            if (!rect.width || !rect.height) return;

            const x =
                (e.clientX - rect.left) / rect.width - 0.5;

            scene.style.setProperty(
                '--sway',
                `${x * 7}deg`
            );
        });

        scene.addEventListener('pointerleave', () => {
            scene.style.setProperty('--sway', '0deg');
        });

        /* =========================================
           CONTROL DE VISIBILIDAD
        ========================================= */

        function syncVisibility() {
            if (!isVisible()) {
                stopFlicker();
                setLamp(lampEnabled);

                if (modal?.open) {
                    closeVideo();
                }

                syncTVPlayback();

                return;
            }

            activate();

            setLamp(lampEnabled);
            startFlicker();

            syncTVPlayback();
        }

        /* =========================================
           OBSERVAR CAMBIOS DE CATEGORÍA
        ========================================= */

        new MutationObserver(() => {
            syncVisibility();
        }).observe(panel, {
            attributes: true,
            attributeFilter: ['hidden', 'class', 'style']
        });

        /* =========================================
           DETECTAR SI LA GALERÍA ESTÁ EN PANTALLA
        ========================================= */

        const tvObserver = new IntersectionObserver(
            entries => {
                tvInViewport = entries[0].isIntersecting;
                syncTVPlayback();
            },
            {
                threshold: 0.25
            }
        );

        tvObserver.observe(scene);

        /* =========================================
           PAUSAR AL CAMBIAR DE PESTAÑA
        ========================================= */

        document.addEventListener(
            'visibilitychange',
            syncVisibility
        );

        reduced.addEventListener('change', () => {
            stopFlicker();

            setLamp(lampEnabled);

            if (reduced.matches) {
                scene.style.setProperty('--sway', '0deg');
            } else {
                startFlicker();
            }

            syncTVPlayback();
        });

/* =========================================
           REAJUSTAR REPRODUCTOR AL CAMBIAR TAMAÑO
        ========================================= */

        window.addEventListener('resize', () => {
            if (!tvHost || !focusMode) return;
        });

        /* =========================================
           INICIALIZACIÓN
        ========================================= */

        select(0);
        syncVisibility();
    }

    /* =========================================
       ESPERAR A QUE CARGUE EL HTML
    ========================================= */

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            initMotionGraphics,
            { once: true }
        );
    } else {
        initMotionGraphics();
    }
})();
