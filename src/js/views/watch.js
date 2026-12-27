window.Views = window.Views || {};

window.Views.watch = {
    activeStreamId: '',
    baseId: '',
    currentType: 'movie',
    isAnime: false,
    meta: null,
    hls: null,
    video: null,
    subBlobUrl: null,
    availableSubtitles: [],
    activeSubtitle: null,
    lastSaveTime: 0,
    userProgress: null,
    shouldRestart: false,
    hideTimer: null,
    nextEpInterval: null,
    countdownActive: false,
    countdownPaused: false,
    countdownValue: 10,
    playbackTimeout: null,
    sourceFailed: false,
    currentSourceUrl: null,
    failedSources: new Set(),
    subtitleOffset: 0,
    subtitleRate: 1.0,

    async render(container, rawId, query = {}) {
        this.activeStreamId = decodeURIComponent(rawId);
        this.shouldRestart = query.restart === 'true';

        if (this.activeStreamId.startsWith('kitsu:')) {
            this.baseId = this.activeStreamId.split(':').slice(0, 2).join(':');
        } else if (this.activeStreamId.includes(':')) {
            this.baseId = this.activeStreamId.split(':')[0];
        } else {
            this.baseId = this.activeStreamId;
        }

        this.isAnime = this.baseId.startsWith('kitsu:');
        this.currentType = 'movie';
        this.meta = null;
        this.userProgress = null;
        this.lastSaveTime = 0;
        this.availableSubtitles = [];
        this.activeSubtitle = null;
        this.countdownActive = false;
        this.currentSourceUrl = null;
        this.subtitleOffset = 0;
        this.subtitleRate = 1.0;

        container.innerHTML = `
            <div class="player-screen paused" id="player-container">
                <video id="main-player" playsinline></video>

                <div class="pause-overlay">
                    <h1 class="pause-title" id="ui-title"><i class="ph-light ph-circle-notch loadspin"></i></h1>
                    <h2 class="pause-ep-title hidden" id="ui-ep-title"></h2>
                    <p class="pause-desc" id="ui-desc"><i class="ph-light ph-circle-notch loadspin"></i></p>
                </div>

                <div id="buffering-spinner" class="player-spinner hidden">
                    <i class="ph-light ph-circle-notch loadspin"></i>
                </div>

                <button class="player-close-btn" id="p-close-btn">
                    <i class="ri-close-line"></i>
                </button>

                <div id="next-ep-overlay" class="next-ep-overlay">
                    <div>
                        <strong id="next-ep-countdown">Próximo episódio em: <span id="next-ep-secs">10</span>s</strong>
                        <span id="next-ep-title"></span>
                    </div>
                    <i class="ph-fill ph-skip-forward" style="font-size: 24px;"></i>
                </div>

                <div class="player-controls" id="player-controls">
                    <div class="progress-container" id="progress-container">
                        <div class="progress-bar" id="progress-bar"></div>
                    </div>
                    <div class="controls-row">
                        <div class="controls-left">
                            <button class="p-btn" id="rewind-btn"><i class="ph-fill ph-rewind"></i></button>
                            <button class="p-btn" id="play-pause-btn"><i class="ph-fill ph-play"></i></button>
                            <button class="p-btn" id="forward-btn"><i class="ph-fill ph-fast-forward"></i></button>
                            <button class="p-btn hidden" id="next-ep-btn"><i class="ph-fill ph-skip-forward"></i></button>
                            <div class="vol-wrapper">
                                <label class="slider">
                                    <button class="p-btn" id="mute-btn">
                                        <i class="ph-fill ph-speaker-high" id="volume-icon"></i>
                                    </button>
                                    <input type="range" class="level" id="volume-slider" min="0" max="1" step="0.05" value="1">
                                </label>
                            </div>
                            <span class="time-label" id="time-display">00:00 / 00:00</span>
                        </div>
                        <div class="controls-right">
                            <button class="p-btn" id="btn-subtitles"><i class="ph-light ph-subtitles"></i></button>
                            <button class="p-btn hidden" id="btn-episodes"><i class="ph-fill ph-cards-three"></i></button>
                            <button class="p-btn" id="btn-sources"><i class="ph-fill ph-monitor-arrow-up"></i></button>
                            <button class="p-btn" id="btn-speed"><i class="ph-fill ph-gear"></i></button>
                            <button class="p-btn" id="fullscreen-btn"><i class="ph-bold ph-corners-out"></i></button>
                        </div>
                    </div>
                </div>

                <!-- Modais Bottom Sheet do Player -->
                <div id="sources-modal" class="p-sheet hidden">
                    <div class="p-sheet-box">
                        <div class="p-sheet-head"><h3>Selecionar Fonte</h3><button class="p-sheet-close" data-close="sources-modal"><i class="ri-close-line"></i></button></div>
                        <div class="p-sheet-list" id="streams-list"></div>
                    </div>
                </div>

                <div id="episodes-modal" class="p-sheet hidden">
                    <div class="p-sheet-box">
                        <div class="p-sheet-head">
                            <select id="season-select" class="det-select"></select>
                            <button class="p-sheet-close" data-close="episodes-modal"><i class="ri-close-line"></i></button>
                        </div>
                        <div class="p-sheet-list" id="episode-list"></div>
                    </div>
                </div>

                <div id="settings-modal" class="p-sheet hidden">
                    <div class="p-sheet-box" style="max-width: 420px;">
                        <div class="p-sheet-head"><h3>Velocidade</h3><button class="p-sheet-close" data-close="settings-modal"><i class="ri-close-line"></i></button></div>
                        <div class="speed-group" id="speed-controls">
                            <button class="speed-btn" data-speed="0.5">0.5x</button>
                            <button class="speed-btn active" data-speed="1">1.0x</button>
                            <button class="speed-btn" data-speed="1.25">1.25x</button>
                            <button class="speed-btn" data-speed="1.5">1.5x</button>
                            <button class="speed-btn" data-speed="2">2.0x</button>
                        </div>

                        <div id="sub-sync-section" class="p-setting-block hidden">
                            <div class="p-setting-label">
                                <span>Sincronia da Legenda (Atraso)</span>
                                <strong id="sub-offset-val">0.0s</strong>
                            </div>
                            <div class="sub-sync-row">
                                <button class="sub-sync-btn" data-offset="-1">-1.0s</button>
                                <button class="sub-sync-btn" data-offset="-0.5">-0.5s</button>
                                <button class="sub-sync-btn reset" id="sub-offset-reset">0s</button>
                                <button class="sub-sync-btn" data-offset="0.5">+0.5s</button>
                                <button class="sub-sync-btn" data-offset="1">+1.0s</button>
                            </div>
                            <span class="sub-sync-hint">Legenda adiantada? Use <strong>+</strong> para atrasar. Atalhos no vídeo: <strong>G</strong> (-0.5s) e <strong>H</strong> (+0.5s).</span>

                            <div class="p-setting-label" style="margin-top: 16px;">
                                <span>Velocidade da Legenda</span>
                                <strong id="sub-rate-val">1.00x</strong>
                            </div>
                            <div class="sub-sync-row">
                                <button class="sub-sync-btn" data-subrate="-0.05">-5%</button>
                                <button class="sub-sync-btn" data-subrate="-0.01">-1%</button>
                                <button class="sub-sync-btn reset" id="sub-rate-reset">1.00x</button>
                                <button class="sub-sync-btn" data-subrate="0.01">+1%</button>
                                <button class="sub-sync-btn" data-subrate="0.05">+5%</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="subtitles-modal" class="p-sheet hidden">
                    <div class="p-sheet-box">
                        <div class="p-sheet-head">
                            <select id="subtitle-filter" class="det-select">
                                <option value="all">Todas as Fontes</option>
                                <option value="native">Nativas do Vídeo</option>
                                <option value="addons">Dos Addons</option>
                            </select>
                            <button class="p-sheet-close" data-close="subtitles-modal"><i class="ri-close-line"></i></button>
                        </div>
                        <div class="p-sheet-list" id="subtitles-list"></div>
                    </div>
                </div>
            </div>
        `;

        this.video = document.getElementById('main-player');
        this.applySubtitleStyle();
        this.bindControls();

        Router.onLeave(() => this.destroy());

        await this.fetchProgress();
        await this.loadMetadata();
    },

    destroy() {
        clearTimeout(this.hideTimer);
        clearInterval(this.nextEpInterval);
        clearTimeout(this.playbackTimeout);
        this.sourceFailed = true;
        this.currentSourceUrl = null;

        if (this._keyHandler) {
            document.removeEventListener('keydown', this._keyHandler);
            this._keyHandler = null;
        }

        if (this.hls) {
            this.hls.destroy();
            this.hls = null;
        }

        if (this.subBlobUrl) {
            URL.revokeObjectURL(this.subBlobUrl);
            this.subBlobUrl = null;
        }

        if (this.video) {
            if (this.video.currentTime > 5 && this.video.duration > 0) {
                this.saveProgressAPI();
            }
            this.video.pause();
            this.video.removeAttribute('src');
            this.video.load(); // Força o Chromium a soltar o buffer de vídeo da RAM imediatamente
            this.video = null;
        }

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }

        window.electronAPI?.clearWatch();
    },

    bindControls() {
        const wrapper = document.getElementById('player-container');
        const v = this.video;
        const spinner = document.getElementById('buffering-spinner');
        const playBtn = document.getElementById('play-pause-btn');

        const togglePlay = () => (v.paused ? this.safePlay() : v.pause());

        document.getElementById('p-close-btn').onclick = () => Router.back();
        playBtn.onclick = togglePlay;
        v.onclick = togglePlay;

        v.onwaiting = () => spinner.classList.remove('hidden');
        v.onplaying = () => spinner.classList.add('hidden');
        v.oncanplay = () => spinner.classList.add('hidden');
        v.onerror = () => {
            if (!this.hls && v.getAttribute('src')) {
                this.handleSourceFailure();
            }
        };

        v.onplay = () => {
            playBtn.innerHTML = '<i class="ph-fill ph-pause"></i>';
            wrapper.classList.remove('paused');
            this.syncRPC(false);
        };
        v.onpause = () => {
            spinner.classList.add('hidden');
            playBtn.innerHTML = '<i class="ph-fill ph-play"></i>';
            wrapper.classList.add('paused');
            this.syncRPC(true);
        };
        v.onseeked = () => this.syncRPC(v.paused);
        v.onratechange = () => this.syncRPC(v.paused);

        v.onloadedmetadata = () => {
            const local = localStorage.getItem('foooly_progress_' + this.activeStreamId);
            if (!this.shouldRestart) {
                if (local && (!this.userProgress || parseFloat(local) > this.userProgress.currentTime)) {
                    v.currentTime = parseFloat(local);
                } else if (this.userProgress) {
                    v.currentTime = this.userProgress.currentTime;
                }
            } else {
                localStorage.removeItem('foooly_progress_' + this.activeStreamId);
            }
            this.userProgress = null;
            this.syncRPC(v.paused);
            this.safePlay();
        };

        v.ontimeupdate = () => this.handleTimeUpdate();
        v.onended = () => {
            if (this.currentType !== 'movie' && this.getNextEpisode()) this.playNextEpisode();
            else UI.toast('Reprodução finalizada.', 'info');
        };

        document.getElementById('rewind-btn').onclick = () => { v.currentTime = Math.max(0, v.currentTime - 10); };
        document.getElementById('forward-btn').onclick = () => { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); };
        document.getElementById('next-ep-btn').onclick = () => this.playNextEpisode();

        const nextOverlay = document.getElementById('next-ep-overlay');
        nextOverlay.onclick = () => this.playNextEpisode();
        nextOverlay.onmouseenter = () => { this.countdownPaused = true; };
        nextOverlay.onmouseleave = () => { this.countdownPaused = false; };

        document.getElementById('progress-container').onclick = (e) => {
            if (!v.duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            v.currentTime = ((e.clientX - rect.left) / rect.width) * v.duration;
        };

        const volSlider = document.getElementById('volume-slider');
        const updateVolIcon = () => {
            const icon = document.getElementById('volume-icon');
            if (v.muted || v.volume === 0) icon.className = 'ph-fill ph-speaker-x';
            else if (v.volume < 0.5) icon.className = 'ph-fill ph-speaker-low';
            else icon.className = 'ph-fill ph-speaker-high';
        };

        volSlider.oninput = (e) => {
            v.volume = parseFloat(e.target.value);
            v.muted = v.volume === 0;
            updateVolIcon();
        };
        document.getElementById('mute-btn').onclick = () => {
            v.muted = !v.muted;
            volSlider.value = v.muted ? 0 : (v.volume || 1);
            if (!v.muted && v.volume === 0) v.volume = 1;
            updateVolIcon();
        };

        document.getElementById('fullscreen-btn').onclick = () => {
            if (!document.fullscreenElement) wrapper.requestFullscreen().catch(() => {});
            else document.exitFullscreen().catch(() => {});
        };

        // Modais
        document.getElementById('btn-sources').onclick = () => this.openModal('sources-modal');
        document.getElementById('btn-episodes').onclick = () => this.openModal('episodes-modal');
        document.getElementById('btn-speed').onclick = () => this.openModal('settings-modal');
        document.getElementById('btn-subtitles').onclick = () => this.openModal('subtitles-modal');
        document.getElementById('subtitle-filter').onchange = () => this.renderSubtitleList();

        document.querySelectorAll('.p-sheet-close').forEach((btn) => {
            btn.onclick = () => this.closeModal(btn.dataset.close);
        });

        document.querySelectorAll('.speed-btn').forEach((btn) => {
            btn.onclick = () => {
                v.playbackRate = parseFloat(btn.dataset.speed);
                document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
            };
        });

        document.querySelectorAll('[data-offset]').forEach((btn) => {
            btn.onclick = () => this.adjustSubtitleSync(parseFloat(btn.dataset.offset), 0);
        });
        document.getElementById('sub-offset-reset').onclick = () => {
            this.subtitleOffset = 0;
            this.applySubtitleTiming();
        };
        document.querySelectorAll('[data-subrate]').forEach((btn) => {
            btn.onclick = () => this.adjustSubtitleSync(0, parseFloat(btn.dataset.subrate));
        });
        document.getElementById('sub-rate-reset').onclick = () => {
            this.subtitleRate = 1.0;
            this.applySubtitleTiming();
        };

        // Auto-hide controles
        wrapper.onmousemove = () => {
            wrapper.style.cursor = 'default';
            wrapper.classList.add('controls-visible');
            document.getElementById('player-controls').style.opacity = '1';
            document.getElementById('p-close-btn').style.opacity = '1';
            clearTimeout(this.hideTimer);
            if (!v.paused) {
                this.hideTimer = setTimeout(() => {
                    wrapper.style.cursor = 'none';
                    wrapper.classList.remove('controls-visible');
                    const c = document.getElementById('player-controls');
                    const b = document.getElementById('p-close-btn');
                    if (c) c.style.opacity = '0';
                    if (b) b.style.opacity = '0';
                }, 3000);
            }
        };

        // Atalhos de teclado
        this._keyHandler = (e) => {
            if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
            const key = e.key.toLowerCase();
            if (key === ' ' || key === 'k') { e.preventDefault(); togglePlay(); }
            else if (key === 'f') { e.preventDefault(); document.getElementById('fullscreen-btn').click(); }
            else if (key === 'm') { e.preventDefault(); document.getElementById('mute-btn').click(); }
            else if (key === 'arrowright') { e.preventDefault(); v.currentTime += 10; }
            else if (key === 'arrowleft') { e.preventDefault(); v.currentTime -= 10; }
            else if (key === 'e') { e.preventDefault(); this.toggleModal('episodes-modal'); }
            else if (key === 'x') { e.preventDefault(); this.toggleModal('sources-modal'); }
            else if (key === 'c') { e.preventDefault(); this.toggleModal('settings-modal'); }
            else if (key === 'escape') {
                const openSheet = document.querySelector('.p-sheet.active');
                if (openSheet) this.closeModal(openSheet.id);
                else if (!document.fullscreenElement) Router.back();
            }
            else if (key === 'g' && this.activeSubtitle) { e.preventDefault(); this.adjustSubtitleSync(-0.5, 0, true); }
            else if (key === 'h' && this.activeSubtitle) { e.preventDefault(); this.adjustSubtitleSync(0.5, 0, true); }
        };
        document.addEventListener('keydown', this._keyHandler);
    },

    handleTimeUpdate() {
        const v = this.video;
        if (!v || !v.duration || isNaN(v.duration)) return;

        const percent = (v.currentTime / v.duration) * 100;
        document.getElementById('progress-bar').style.width = `${percent}%`;
        const fmt = (t) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
        document.getElementById('time-display').innerText = `${fmt(v.currentTime)} / ${fmt(v.duration)}`;

        if (v.currentTime > 0) {
            localStorage.setItem('foooly_progress_' + this.activeStreamId, v.currentTime);
        }

        if (this.meta && Math.abs(v.currentTime - this.lastSaveTime) > 10) {
            this.lastSaveTime = v.currentTime;
            this.saveProgressAPI();
        }

        const nextEp = this.getNextEpisode();
        if (nextEp) {
            document.getElementById('next-ep-btn').classList.remove('hidden');
            const left = v.duration - v.currentTime;
            const overlay = document.getElementById('next-ep-overlay');

            if (left <= 15 && left > 0) {
                if (!this.countdownActive) {
                    this.countdownActive = true;
                    this.countdownValue = 10;
                    overlay.classList.add('show');
                    document.getElementById('next-ep-title').innerText = nextEp.name || nextEp.title || `Episódio ${nextEp.episode}`;
                    this.nextEpInterval = setInterval(() => {
                        if (!this.countdownPaused) {
                            this.countdownValue--;
                            const secEl = document.getElementById('next-ep-secs');
                            if (secEl) secEl.innerText = this.countdownValue;
                            if (this.countdownValue <= 0) {
                                clearInterval(this.nextEpInterval);
                                this.playNextEpisode();
                            }
                        }
                    }, 1000);
                }
            } else if (this.countdownActive) {
                this.countdownActive = false;
                clearInterval(this.nextEpInterval);
                overlay.classList.remove('show');
            }
        }
    },

    async fetchProgress() {
        const res = await API.request('/api/progress');
        if (res.ok && res.data?.progress) {
            this.userProgress = res.data.progress.find((p) => p.streamId === this.activeStreamId) || null;
        }
    },

    saveProgressAPI() {
        if (!this.meta || !this.video) return;
        const epTitle = document.getElementById('ui-ep-title')?.innerText || '';
        API.request('/api/progress', {
            method: 'POST',
            body: {
                streamId: this.activeStreamId,
                baseId: this.baseId,
                type: this.currentType,
                title: this.meta.name,
                subtitle: this.currentType === 'movie' ? '' : epTitle,
                thumbnail: this.meta.background || this.meta.poster || '',
                currentTime: this.video.currentTime,
                duration: this.video.duration
            }
        });
    },

    async loadMetadata() {
        try {
            let data = null;
            if (this.isAnime) {
                data = await API.fetchExternal(`https://anime-kitsu.strem.fun/meta/anime/${this.baseId}.json`);
                this.currentType = 'anime';
            } else {
                let res = await API.request(`/api/meta/series/${this.baseId}`);
                if (res.ok && res.data?.meta) {
                    data = res.data;
                    this.currentType = 'series';
                } else {
                    res = await API.request(`/api/meta/movie/${this.baseId}`);
                    if (res.ok && res.data?.meta) {
                        data = res.data;
                        this.currentType = 'movie';
                    }
                }
            }

            if (!data?.meta || !document.getElementById('ui-title')) {
                this.checkSavedSourceAndPlay();
                return;
            }

            this.meta = data.meta;
            document.getElementById('ui-title').innerText = this.meta.name || 'Sem título';
            document.getElementById('ui-desc').innerText = this.meta.description || 'Sinopse indisponível.';

            if (this.meta.videos?.length) {
                document.getElementById('btn-episodes').classList.remove('hidden');

                if (this.activeStreamId === this.baseId) {
                    const valid = this.isAnime ? [...this.meta.videos] : this.meta.videos.filter((v) => v.season > 0);
                    const first = (valid.length ? valid : [...this.meta.videos])
                        .sort((a, b) => (a.season || 0) - (b.season || 0) || (a.episode || 0) - (b.episode || 0))[0];
                    this.activeStreamId = this.isAnime
                        ? `${this.baseId}:${first.episode}`
                        : `${this.baseId}:${first.season}:${first.episode}`;
                }

                this.updateEpisodeLabel();
                this.renderEpisodesModal();
            }

            this.syncRPC(true);
            this.checkSavedSourceAndPlay();
        } catch (err) {
            this.checkSavedSourceAndPlay();
        }
    },

    updateEpisodeLabel() {
        if (!this.meta?.videos) return;
        const parts = this.activeStreamId.split(':');
        const epEl = document.getElementById('ui-ep-title');
        epEl.classList.remove('hidden');

        if (this.isAnime) {
            const epNum = parts.length === 3 ? parts[2] : parts[1];
            const ep = this.meta.videos.find((e) => e.episode == epNum);
            epEl.innerText = `Episódio ${epNum}${ep?.title ? ' — ' + ep.title : ''}`;
        } else {
            const ep = this.meta.videos.find((e) => e.season == parts[1] && e.episode == parts[2]);
            epEl.innerText = `T${parts[1]} E${parts[2]}${ep?.name ? ' — ' + ep.name : ''}`;
        }
    },

    getNextEpisode() {
        if (this.currentType === 'movie' || !this.meta?.videos) return null;
        const sorted = this.isAnime
            ? [...this.meta.videos].sort((a, b) => a.episode - b.episode)
            : [...this.meta.videos].sort((a, b) => (a.season || 0) - (b.season || 0) || a.episode - b.episode);

        const idx = sorted.findIndex((ep) => {
            const id = this.isAnime ? `${this.baseId}:${ep.episode}` : `${this.baseId}:${ep.season || 1}:${ep.episode}`;
            return id === this.activeStreamId;
        });
        return (idx !== -1 && idx < sorted.length - 1) ? sorted[idx + 1] : null;
    },

    playNextEpisode() {
        clearInterval(this.nextEpInterval);
        this.countdownActive = false;
        document.getElementById('next-ep-overlay')?.classList.remove('show');

        const next = this.getNextEpisode();
        if (!next) return;
        localStorage.removeItem('foooly_progress_' + this.activeStreamId);
        this.selectEpisode(next.season || 1, next.episode);
    },

    renderEpisodesModal() {
        const select = document.getElementById('season-select');
        const list = document.getElementById('episode-list');
        const normalized = this.meta.videos.map((e) => ({ ...e, season: e.season || 1 }));
        const seasons = [...new Set(normalized.map((e) => e.season))].sort((a, b) => a - b);

        select.style.display = (this.isAnime || seasons.length === 1) ? 'none' : 'block';
        select.innerHTML = seasons.map((s) => `<option value="${s}">Temporada ${s}</option>`).join('');

        const renderSeason = (sNum) => {
            const eps = normalized.filter((e) => e.season == sNum);
            list.innerHTML = eps.map((ep) => {
                const epId = this.isAnime ? `${this.baseId}:${ep.episode}` : `${this.baseId}:${ep.season}:${ep.episode}`;
                const active = epId === this.activeStreamId;
                const badge = this.isAnime ? `EP${ep.episode}` : `T${ep.season} E${ep.episode}`;
                return `
                    <div class="p-item ${active ? 'active' : ''}" data-s="${ep.season}" data-e="${ep.episode}">
                        <img src="${ep.thumbnail || ''}" class="p-ep-thumb" loading="lazy" onerror="this.style.display='none'">
                        <div>
                            <strong>${badge} - ${ep.name || ep.title || 'Episódio ' + ep.episode}</strong>
                            <span>${ep.description || 'Sem descrição.'}</span>
                        </div>
                    </div>
                `;
            }).join('');

            list.querySelectorAll('.p-item').forEach((el) => {
                el.onclick = () => this.selectEpisode(Number(el.dataset.s), Number(el.dataset.e));
            });
        };

        select.onchange = (e) => renderSeason(e.target.value);
        const curSeason = (!this.isAnime && this.activeStreamId.includes(':')) ? this.activeStreamId.split(':')[1] : seasons[0];
        select.value = curSeason;
        renderSeason(curSeason);
    },

    selectEpisode(s, e) {
        clearTimeout(this.playbackTimeout);
        this.sourceFailed = true;
        this.currentSourceUrl = null;
        if (this.hls) { this.hls.destroy(); this.hls = null; }
        this.video.pause();
        this.video.removeAttribute('src');
        this.video.load();

        this.activeStreamId = this.isAnime ? `${this.baseId}:${e}` : `${this.baseId}:${s}:${e}`;
        this.closeModal('episodes-modal');
        this.updateEpisodeLabel();
        this.renderEpisodesModal();
        this.checkSavedSourceAndPlay();
    },

    checkSavedSourceAndPlay() {
        const isFirstTimePlayer = !localStorage.getItem('foooly_player_opened');
        const saved = localStorage.getItem('foooly_source_' + this.activeStreamId);

        if (isFirstTimePlayer) {
            localStorage.setItem('foooly_player_opened', 'true');
            this.openModal('sources-modal');
            return;
        }

        if (saved && !saved.startsWith('magnet:')) {
            this.playStream(saved);
        } else {
            this.openModal('sources-modal');
        }
    },

    handleSourceFailure() {
        if (this.sourceFailed || !this.video) return;
        this.sourceFailed = true;

        clearTimeout(this.playbackTimeout);
        document.getElementById('buffering-spinner')?.classList.add('hidden');

        if (this.hls) {
            this.hls.destroy();
            this.hls = null;
        }

        if (this.currentSourceUrl) {
            this.failedSources.add(this.currentSourceUrl);
            this.currentSourceUrl = null;
        }

        this.video.pause();
        this.video.removeAttribute('src');
        this.video.load();

        localStorage.removeItem('foooly_source_' + this.activeStreamId);

        UI.toast('Não foi possível iniciar com essa fonte.', 'error');
        this.openModal('sources-modal');
    },

    async fetchSources() {
        const list = document.getElementById('streams-list');
        list.innerHTML = '<p class="muted-center"><i class="ph-light ph-circle-notch loadspin"></i> Buscando fontes...</p>';

        const addons = JSON.parse(localStorage.getItem('stremio_addons_v2')) || [];
        const results = await Promise.all(addons.map(async (addon) => {
            if (!addon.active || addon.url.includes('cinemeta') || addon.url.includes('tmdb-addon')) return [];
            const base = addon.url.split('/manifest.json')[0];
            const data = await API.fetchExternal(`${base}/stream/${this.currentType}/${this.activeStreamId}.json`);
            return (data?.streams || []).map((s) => ({ ...s, addonName: addon.name }));
        }));

        const streams = results.flat().filter((s) => s.url);
        if (!document.getElementById('streams-list')) return;

        if (!streams.length) {
            list.innerHTML = '<p class="muted-center">Nenhuma fonte HTTP/HLS encontrada nos seus addons.</p>';
            return;
        }

        const activeUrl = this.currentSourceUrl || localStorage.getItem('foooly_source_' + this.activeStreamId);

        streams.sort((a, b) => Number(this.failedSources.has(a.url)) - Number(this.failedSources.has(b.url)));

        list.innerHTML = '';
        streams.forEach((stream) => {
            const isActive = stream.url === activeUrl && !this.failedSources.has(stream.url);
            const isFailed = this.failedSources.has(stream.url);

            const item = document.createElement('div');
            item.className = `p-item${isActive ? ' active' : ''}${isFailed ? ' failed' : ''}`;

            const statusBadge = isActive
                ? '<span class="source-badge active"><i class="ri-rhythm-line"></i> Reproduzindo</span>'
                : isFailed
                    ? '<span class="source-badge failed"><i class="ri-error-warning-fill"></i> Falhou</span>'
                    : '';

            const rightIcon = isActive
                ? '<i class="ri-checkbox-circle-fill" style="font-size:1.7rem; color: #fff;"></i>'
                : isFailed
                    ? '<i class="ri-close-circle-line" style="font-size:1.7rem; color: #ff5252;"></i>'
                    : '<i class="ri-play-fill" style="font-size:1.8rem;"></i>';

            item.innerHTML = `
                <div style="flex:1; min-width:0;">
                    <div class="source-title-row">
                        <strong>${stream.addonName}</strong>
                        ${statusBadge}
                    </div>
                    <span>${(stream.title || stream.name || 'Stream').replace(/\n/g, ' • ')}</span>
                </div>
                ${rightIcon}
            `;

            item.onclick = () => {
                if (isActive) {
                    this.closeModal('sources-modal');
                    this.safePlay();
                    return;
                }
                localStorage.setItem('foooly_source_' + this.activeStreamId, stream.url);
                this.closeModal('sources-modal');
                this.playStream(stream.url);
            };
            list.appendChild(item);
        });
    },

    playStream(url) {
        const spinner = document.getElementById('buffering-spinner');
        spinner?.classList.remove('hidden');

        clearTimeout(this.playbackTimeout);
        this.sourceFailed = false;

        this.currentSourceUrl = url;
        this.failedSources.delete(url);

        if (this.hls) {
            this.hls.destroy();
            this.hls = null;
        }

        this.playbackTimeout = setTimeout(() => {
            if (this.video && this.video.readyState < 2) {
                this.handleSourceFailure();
            }
        }, 12000);

        const isHls = url.includes('.m3u8') || url.includes('.m3u');
        if (isHls && window.Hls && Hls.isSupported()) {
            let networkRetries = 0;
            let mediaRetries = 0;

            this.hls = new Hls({ enableWorker: true, maxBufferLength: 30, maxMaxBufferLength: 60 });
            this.hls.loadSource(url);
            this.hls.attachMedia(this.video);
            this.hls.on(Hls.Events.MANIFEST_PARSED, () => this.safePlay());
            this.hls.on(Hls.Events.ERROR, (_, data) => {
                if (!data.fatal) return;

                if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 1) {
                    networkRetries++;
                    this.hls.startLoad();
                } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 1) {
                    mediaRetries++;
                    this.hls.recoverMediaError();
                } else {
                    this.handleSourceFailure();
                }
            });
        } else {
            this.video.src = url;
            this.safePlay();
        }
    },

    safePlay() {
        if (!this.video) return;
        const promise = this.video.play();
        if (promise !== undefined) {
            promise.catch((err) => {
                if (err.name === 'NotSupportedError') {
                    this.handleSourceFailure();
                }
            });
        }
    },

    // LEGENDAS 
    async fetchSubtitles() {
        this.availableSubtitles = [];
        const list = document.getElementById('subtitles-list');
        list.innerHTML = '<p class="muted-center"><i class="ph-light ph-circle-notch loadspin"></i> Buscando legendas...</p>';

        if (this.video?.textTracks) {
            Array.from(this.video.textTracks).forEach((t, i) => {
                if (t.id !== 'addon-track') {
                    this.availableSubtitles.push({ id: `native_${i}`, type: 'native', label: t.label || t.language || `Faixa ${i + 1}`, source: 'Nativa', index: i });
                }
            });
        }

        const addons = JSON.parse(localStorage.getItem('stremio_addons_v2')) || [];
        await Promise.all(addons.map(async (addon) => {
            if (!addon.tags?.includes('Legendas')) return;
            const base = addon.url.split('/manifest.json')[0];
            const data = await API.fetchExternal(`${base}/subtitles/${this.currentType}/${this.activeStreamId}.json`);
            (data?.subtitles || []).forEach((sub, idx) => {
                this.availableSubtitles.push({
                    id: `addon_${addon.name}_${idx}`,
                    type: 'addon',
                    label: sub.lang || sub.language || 'Legenda',
                    source: addon.name,
                    url: sub.url
                });
            });
        }));

        this.renderSubtitleList();
    },

    disableSubtitles() {
        if (this.video?.textTracks) Array.from(this.video.textTracks).forEach((t) => { t.mode = 'disabled'; });
        document.getElementById('addon-track')?.remove();
        if (this.subBlobUrl) { URL.revokeObjectURL(this.subBlobUrl); this.subBlobUrl = null; }
        this.activeSubtitle = null;
        this.subtitleOffset = 0;
        this.subtitleRate = 1.0;
        document.getElementById('sub-sync-section')?.classList.add('hidden');
        document.querySelector('#btn-subtitles i').className = 'ph-light ph-subtitles';
    },

    getActiveTextTrack() {
        if (!this.video?.textTracks) return null;
        return Array.from(this.video.textTracks).find((t) => t.mode === 'showing') || null;
    },

    updateSubtitleSyncUI() {
        const offEl = document.getElementById('sub-offset-val');
        const rateEl = document.getElementById('sub-rate-val');
        if (offEl) {
            const sign = this.subtitleOffset > 0 ? '+' : '';
            offEl.innerText = `${sign}${this.subtitleOffset.toFixed(1)}s`;
        }
        if (rateEl) {
            rateEl.innerText = `${this.subtitleRate.toFixed(2)}x`;
        }
    },

    adjustSubtitleSync(deltaOffset = 0, deltaRate = 0, showToast = false) {
        if (!this.activeSubtitle) return;
        this.subtitleOffset = Math.round((this.subtitleOffset + deltaOffset) * 10) / 10;
        this.subtitleRate = Math.min(2.0, Math.max(0.5, Math.round((this.subtitleRate + deltaRate) * 100) / 100));
        this.applySubtitleTiming();

        if (showToast) {
            const sign = this.subtitleOffset > 0 ? '+' : '';
            UI.toast(`Legenda: ${sign}${this.subtitleOffset.toFixed(1)}s`, 'info', 1500);
        }
    },

    applySubtitleTiming() {
        this.updateSubtitleSyncUI();
        const track = this.getActiveTextTrack();
        if (!track || !track.cues) return;

        for (let i = 0; i < track.cues.length; i++) {
            const cue = track.cues[i];
            if (cue._origStart === undefined) {
                cue._origStart = cue.startTime;
                cue._origEnd = cue.endTime;
            }
            const newStart = Math.max(0, (cue._origStart / this.subtitleRate) + this.subtitleOffset);
            const newEnd = Math.max(newStart + 0.1, (cue._origEnd / this.subtitleRate) + this.subtitleOffset);
            cue.startTime = newStart;
            cue.endTime = newEnd;
        }

        track.mode = 'hidden';
        track.mode = 'showing';
    },

    renderSubtitleList() {
        const list = document.getElementById('subtitles-list');
        const filter = document.getElementById('subtitle-filter').value;
        list.innerHTML = '';

        const off = document.createElement('div');
        off.className = `p-item ${!this.activeSubtitle ? 'active' : ''}`;
        off.innerHTML = '<strong>Desativar Legendas</strong>';
        off.onclick = () => { this.disableSubtitles(); this.closeModal('subtitles-modal'); };
        list.appendChild(off);

        const filtered = this.availableSubtitles.filter((s) => filter === 'all' || s.type === filter);
        filtered.forEach((sub) => {
            const active = this.activeSubtitle?.id === sub.id;
            const el = document.createElement('div');
            el.className = `p-item ${active ? 'active' : ''}`;
            el.innerHTML = `<div><strong>${sub.label}</strong><span>Fonte: ${sub.source}</span></div>`;
            el.onclick = async () => {
                this.disableSubtitles();
                this.activeSubtitle = sub;
                document.querySelector('#btn-subtitles i').className = 'ph-fill ph-subtitles';

                if (sub.type === 'native') {
                    this.video.textTracks[sub.index].mode = 'showing';
                    this.closeModal('subtitles-modal');
                } else {
                    const res = await window.electronAPI.apiRequest({ rawUrl: sub.url, method: 'GET' });
                    if (!res.ok || typeof res.data !== 'string') {
                        this.disableSubtitles();
                        return UI.toast('Falha ao baixar legenda.', 'error');
                    }
                    let text = res.data;
                    if (text.includes('-->') && !text.trim().startsWith('WEBVTT')) {
                        text = 'WEBVTT\n\n' + text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
                    }
                    text = text.replace(/<font[^>]*>|<\/font>|\{\\an\d\}/gi, '');
                    this.subBlobUrl = URL.createObjectURL(new Blob([text], { type: 'text/vtt;charset=utf-8' }));

                    const track = document.createElement('track');
                    track.id = 'addon-track';
                    track.kind = 'subtitles';
                    track.label = sub.label;
                    track.src = this.subBlobUrl;
                    track.default = true;
                    this.video.appendChild(track);
                    setTimeout(() => {
                        if (this.video?.textTracks.length) this.video.textTracks[this.video.textTracks.length - 1].mode = 'showing';
                        this.closeModal('subtitles-modal');
                    }, 120);
                }
            };
            list.appendChild(el);
        });
    },

    applySubtitleStyle() {
        const s = JSON.parse(localStorage.getItem('foooly_subtitle_settings'));
        if (!s) return;
        document.getElementById('player-container')?.classList.toggle('sub-pos-top', (s.position || '').startsWith('top'));
        document.getElementById('custom-sub-style')?.remove();

        const hexToRgba = (hex, alpha) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        };

        const bgColor = hexToRgba(s.bgColor || '#000000', s.bgOpacity ?? 0);
        let textShadow = 'none';

        if (s.style === 'shadow') {
            const alpha = parseFloat(s.shadowOpacity);
            const rgba = hexToRgba(s.effectColor || '#000000', isNaN(alpha) ? 0.8 : alpha);
            const dist = Number(s.shadowDist ?? 2);
            const blur = Number(s.shadowBlur ?? 3);
            const rad = Number(s.shadowAngle ?? 45) * (Math.PI / 180);
            const x = (Math.cos(rad) * dist).toFixed(2);
            const y = (Math.sin(rad) * dist).toFixed(2);
            const layer = `${x}px ${y}px ${blur}px ${rgba}`;
            textShadow = `${layer}, ${layer}`;
        } else if (s.style === 'outline') {
            const color = s.effectColor || '#000000';
            const t = Number(s.outlineThickness ?? 3);
            const shadows = [];
            for (let i = 0; i < 360; i += 22.5) {
                const rad = i * (Math.PI / 180);
                shadows.push(`${(Math.cos(rad) * t).toFixed(2)}px ${(Math.sin(rad) * t).toFixed(2)}px 0 ${color}`);
            }
            textShadow = shadows.join(', ');
        }

        const style = document.createElement('style');
        style.id = 'custom-sub-style';
        style.innerHTML = `
            video::cue {
                color: ${s.color || '#ffffff'} !important;
                background-color: ${bgColor} !important;
                font-weight: ${s.weight || 400} !important;
                font-style: ${s.italic ? 'italic' : 'normal'} !important;
                text-decoration: ${s.underline ? 'underline' : 'none'} !important;
                text-shadow: ${textShadow} !important;
                font-size: clamp(16px, 3.8vw, 36px) !important;
                line-height: 1.3 !important;
                white-space: pre-wrap !important;
            }
            video::-webkit-media-text-track-display { text-align: center !important; }
        `;
        document.head.appendChild(style);
    },

    openModal(id) {
        const m = document.getElementById(id);
        if (!m) return;
        if (this.video && !this.video.paused) this.video.pause();
        m.classList.remove('hidden');
        requestAnimationFrame(() => m.classList.add('active'));
        if (id === 'sources-modal') this.fetchSources();
        if (id === 'subtitles-modal') this.fetchSubtitles();
        if (id === 'settings-modal') {
            document.getElementById('sub-sync-section')?.classList.toggle('hidden', !this.activeSubtitle);
            this.updateSubtitleSyncUI();
        }
    },

    closeModal(id) {
        const m = document.getElementById(id);
        if (!m) return;
        m.classList.remove('active');
        setTimeout(() => m.classList.add('hidden'), 220);
    },

    toggleModal(id) {
        const m = document.getElementById(id);
        if (m.classList.contains('active')) this.closeModal(id);
        else this.openModal(id);
    },

    syncRPC(isPaused) {
        if (!window.electronAPI || !this.meta || !this.video) return;
        const epText = document.getElementById('ui-ep-title')?.innerText;
        const payload = {
            name: this.meta.name || 'Foooly Play',
            state: this.currentType === 'movie'
                ? `Filme (${this.meta.year || this.meta.releaseInfo || ''})`
                : (epText || 'Assistindo'),
            coverUrl: this.meta.poster || this.meta.background || 'icon'
        };

        if (isPaused) {
            window.electronAPI.pauseWatch(payload);
        } else {
            if (this.video.duration > 0 && isFinite(this.video.duration)) {
                const now = Date.now();
                const rate = this.video.playbackRate || 1;
                payload.startTimestamp = Math.round(now - (this.video.currentTime / rate) * 1000);
                payload.endTimestamp = Math.round(now + ((this.video.duration - this.video.currentTime) / rate) * 1000);
            }
            window.electronAPI.updateWatch(payload);
        }
    }
};