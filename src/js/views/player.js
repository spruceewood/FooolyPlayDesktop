window.Views = window.Views || {};

window.Views.player = {
    video: null,
    hls: null,
    syncInterval: null,
    classTimeout: null,
    logoTimeout: null,
    hideTimer: null,
    gradeId: null,
    watermarkUrl: '',
    channelName: 'TV Ao Vivo',
    currentProgramId: null,

    render(container, rawId) {
        const activeId = decodeURIComponent(rawId);
        const savedRaw = localStorage.getItem('foooly_source_' + activeId);
        if (!savedRaw) {
            UI.toast('Nenhuma fonte selecionada.', 'error');
            return Router.back();
        }

        const saved = JSON.parse(savedRaw);
        this.gradeId = saved.grade_id;
        this.watermarkUrl = saved.watermark_url || '';
        this.channelName = saved.channel_name || 'TV Ao Vivo';
        this.currentProgramId = null;

        container.innerHTML = `
            <div class="player-screen" id="tv-player-container">
                <video id="tv-video" autoplay playsinline></video>

                <div id="wm-container" class="wm-container hidden">
                    <img id="wm-img" src="">
                    <div id="wm-aovivo" class="wm-aovivo hidden">ao vivo</div>
                </div>

                <div id="classificacao" class="classificacao-overlay">
                    <img id="class-img" class="hidden" src="">
                    <p id="class-text"></p>
                </div>

                <div class="live-badge" id="tv-badge">
                    <div class="live-dot" id="tv-dot"></div>
                    <span id="tv-badge-text">AO VIVO</span>
                </div>

                <div id="tv-spinner" class="player-spinner hidden">
                    <i class="ph-light ph-circle-notch loadspin"></i>
                </div>

                <button class="player-close-btn" id="tv-close"><i class="ri-close-line"></i></button>

                <div class="player-controls" id="tv-controls">
                    <div class="controls-row">
                        <div class="controls-left">
                            <button class="p-btn" id="tv-play-btn"><i class="ph-fill ph-pause"></i></button>
                            <div class="vol-wrapper">
                                <label class="slider">
                                    <button class="p-btn" id="tv-mute-btn">
                                        <i class="ph-fill ph-speaker-high" id="volume-icon"></i>
                                    </button>
                                    <input type="range" class="level" id="tv-vol-slider" min="0" max="1" step="0.05" value="1">
                                </label>
                            </div>
                        </div>
                        <div class="controls-right">
                            <button class="p-btn" id="tv-fs-btn"><i class="ph-bold ph-corners-out"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.video = document.getElementById('tv-video');
        this.bindControls();
        Router.onLeave(() => this.destroy());

        this.syncProgram();
        this.syncInterval = setInterval(() => this.syncProgram(), 5000);
    },

    destroy() {
        clearInterval(this.syncInterval);
        clearTimeout(this.classTimeout);
        clearTimeout(this.logoTimeout);
        clearTimeout(this.hideTimer);
        if (this._keyHandler) document.removeEventListener('keydown', this._keyHandler);
        if (this.hls) { this.hls.destroy(); this.hls = null; }
        if (this.video) {
            this.video.pause();
            this.video.removeAttribute('src');
            this.video.load();
            this.video = null;
        }
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        window.electronAPI?.clearWatch();
    },

    async syncProgram() {
        const res = await API.request(`/api/grade/${this.gradeId}/playing-now`);
        if (!res.ok || !this.video) return;
        const data = res.data;

        const wm = document.getElementById('wm-container');
        const wmImg = document.getElementById('wm-img');
        const wmLive = document.getElementById('wm-aovivo');
        const spinner = document.getElementById('tv-spinner');

        if (data.playing) {
            wm.classList.remove('hide-logo');
            clearTimeout(this.logoTimeout);

            if (data.exibir_watermark && this.watermarkUrl) {
                wmImg.src = this.watermarkUrl;
                wm.className = `wm-container ${data.logo_posicao ? 'wm-' + data.logo_posicao : 'wm-top-right'}`;
                if (data.logo_animado && !data.is_aovivo) {
                    this.logoTimeout = setTimeout(() => wm.classList.add('hide-logo'), 30000);
                }
                wmLive.classList.toggle('hidden', !data.is_aovivo);
            } else {
                wm.classList.add('hidden');
            }

            document.getElementById('tv-badge-text').innerText = data.is_comercial ? 'COMERCIAL' : 'AO VIVO';
            document.getElementById('tv-dot').style.background = data.is_comercial ? '#ffd60a' : '#fff';

            if (data.id !== this.currentProgramId) {
                this.currentProgramId = data.id;
                this.playStream(data.url_conteudo, data.seek_to);

                window.electronAPI?.updateWatch({
                    name: this.channelName,
                    state: data.is_comercial ? 'Intervalo Comercial' : (data.titulo || 'Ao Vivo'),
                    coverUrl: this.watermarkUrl || 'icon'
                });

                if (data.classificacao_texto || data.classificacao_url) {
                    this.showClassificacao(data.classificacao_url, data.classificacao_texto, data.classificacao_tempo);
                }
            }
        } else if (this.currentProgramId !== 'offline') {
            this.currentProgramId = 'offline';
            wm.classList.add('hidden');
            document.getElementById('tv-badge-text').innerText = 'FORA DO AR';
            document.getElementById('tv-dot').style.background = '#888';
            if (this.hls) { this.hls.destroy(); this.hls = null; }
            this.video.removeAttribute('src');
            this.video.load();
            spinner.innerHTML = '<i class="ri-tv-2-line"></i><span>Sinal Indisponível</span>';
            spinner.classList.remove('hidden');
        }
    },

    showClassificacao(imgUrl, texto, secs) {
        clearTimeout(this.classTimeout);
        const overlay = document.getElementById('classificacao');
        const img = document.getElementById('class-img');
        if (imgUrl) { img.src = imgUrl; img.classList.remove('hidden'); }
        else img.classList.add('hidden');
        document.getElementById('class-text').innerText = texto || '';
        overlay.classList.add('show-overlay');
        this.classTimeout = setTimeout(() => overlay.classList.remove('show-overlay'), (secs || 10) * 1000);
    },

    playStream(url, seekTo) {
        const spinner = document.getElementById('tv-spinner');
        spinner.innerHTML = '<i class="ph-light ph-circle-notch loadspin"></i>';
        spinner.classList.remove('hidden');

        if (this.hls) { this.hls.destroy(); this.hls = null; }

        const start = () => {
            if (seekTo > 0) this.video.currentTime = seekTo;
            this.video.play().catch(() => {});
        };

        if ((url.includes('.m3u8') || url.includes('.m3u')) && window.Hls && Hls.isSupported()) {
            this.hls = new Hls({ liveSyncDurationCount: 3, enableWorker: true });
            this.hls.loadSource(url);
            this.hls.attachMedia(this.video);
            this.hls.on(Hls.Events.MANIFEST_PARSED, start);
        } else {
            this.video.src = url;
            this.video.addEventListener('loadedmetadata', start, { once: true });
        }
    },

    bindControls() {
        const wrapper = document.getElementById('tv-player-container');
        const v = this.video;
        const spinner = document.getElementById('tv-spinner');
        const playBtn = document.getElementById('tv-play-btn');

        document.getElementById('tv-close').onclick = () => Router.back();
        const toggle = () => (v.paused ? v.play().catch(() => {}) : v.pause());
        playBtn.onclick = toggle;
        v.onclick = toggle;

        v.onwaiting = () => spinner.classList.remove('hidden');
        v.onplaying = () => spinner.classList.add('hidden');
        v.onplay = () => { playBtn.innerHTML = '<i class="ph-fill ph-pause"></i>'; };
        v.onpause = () => { playBtn.innerHTML = '<i class="ph-fill ph-play"></i>'; };

        const slider = document.getElementById('tv-vol-slider');
        slider.oninput = (e) => { v.volume = parseFloat(e.target.value); v.muted = v.volume === 0; };
        document.getElementById('tv-mute-btn').onclick = () => {
            v.muted = !v.muted;
            slider.value = v.muted ? 0 : (v.volume || 1);
        };
        document.getElementById('tv-fs-btn').onclick = () => {
            if (!document.fullscreenElement) wrapper.requestFullscreen().catch(() => {});
            else document.exitFullscreen().catch(() => {});
        };

        wrapper.onmousemove = () => {
            wrapper.style.cursor = 'default';
            ['tv-controls', 'tv-badge', 'tv-close'].forEach((id) => {
                const el = document.getElementById(id);
                if (el) el.style.opacity = '1';
            });
            clearTimeout(this.hideTimer);
            if (!v.paused) {
                this.hideTimer = setTimeout(() => {
                    wrapper.style.cursor = 'none';
                    ['tv-controls', 'tv-badge', 'tv-close'].forEach((id) => {
                        const el = document.getElementById(id);
                        if (el) el.style.opacity = '0';
                    });
                }, 3000);
            }
        };

        this._keyHandler = (e) => {
            const k = e.key.toLowerCase();
            if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
            else if (k === 'f') { e.preventDefault(); document.getElementById('tv-fs-btn').click(); }
            else if (k === 'm') { e.preventDefault(); document.getElementById('tv-mute-btn').click(); }
            else if (k === 'escape' && !document.fullscreenElement) Router.back();
        };
        document.addEventListener('keydown', this._keyHandler);
    }
};