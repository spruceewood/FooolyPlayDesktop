window.Views = window.Views || {};

window.Views.live = {
    video: null,
    hls: null,
    hideTimer: null,

    render(container, rawId) {
        const activeId = decodeURIComponent(rawId);
        const savedRaw = localStorage.getItem('foooly_source_' + activeId);
        if (!savedRaw) {
            UI.toast('Nenhuma fonte selecionada.', 'error');
            return Router.back();
        }

        let streamUrl = savedRaw;
        let chName = 'TV Ao Vivo';
        let chLogo = 'icon';
        try {
            const parsed = JSON.parse(savedRaw);
            streamUrl = parsed.url;
            chName = parsed.channel_name || chName;
            chLogo = parsed.channel_logo || chLogo;
        } catch {}

        container.innerHTML = `
            <div class="player-screen" id="live-container">
                <video id="live-video" autoplay playsinline></video>
                <div class="live-badge" id="live-badge"><div class="live-dot"></div> <span>AO VIVO: ${chName}</span></div>
                <div id="live-spinner" class="player-spinner"><i class="ph-light ph-circle-notch loadspin"></i></div>
                <button class="player-close-btn" id="live-close"><i class="ri-close-line"></i></button>

                <div class="player-controls" id="live-controls">
                    <div class="controls-row">
                        <div class="controls-left">
                            <button class="p-btn" id="live-play-btn"><i class="ph-fill ph-pause"></i></button>
                            <div class="vol-wrapper">
                                <label class="slider">
                                    <button class="p-btn" id="live-mute-btn">
                                        <i class="ph-fill ph-speaker-high" id="volume-icon"></i>
                                    </button>
                                    <input type="range" class="level" id="live-vol-slider" min="0" max="1" step="0.05" value="1">
                                </label>
                            </div>
                        </div>
                        <div class="controls-right">
                            <button class="p-btn" id="live-fs-btn"><i class="ph-bold ph-corners-out"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.video = document.getElementById('live-video');
        Router.onLeave(() => this.destroy());
        this.bindControls();
        this.playStream(streamUrl);

        window.electronAPI?.updateWatch({
            name: chName,
            state: 'Assistindo Ao Vivo',
            coverUrl: chLogo
        });
    },

    destroy() {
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

    playStream(url) {
        const spinner = document.getElementById('live-spinner');
        if ((url.includes('.m3u8') || url.includes('.m3u')) && window.Hls && Hls.isSupported()) {
            this.hls = new Hls({ liveSyncDurationCount: 3, enableWorker: true });
            this.hls.loadSource(url);
            this.hls.attachMedia(this.video);
            this.hls.on(Hls.Events.MANIFEST_PARSED, () => this.video.play().catch(() => {}));
            this.hls.on(Hls.Events.ERROR, (_, data) => {
                if (data.fatal) {
                    if (data.type === Hls.ErrorTypes.NETWORK_ERROR) this.hls.startLoad();
                    else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) this.hls.recoverMediaError();
                    else {
                        this.hls.destroy();
                        spinner.innerHTML = '<i class="ri-error-warning-line"></i><span>Sinal Caiu</span>';
                        spinner.classList.remove('hidden');
                    }
                }
            });
        } else {
            this.video.src = url;
            this.video.play().catch(() => {});
        }
    },

    bindControls() {
        const wrapper = document.getElementById('live-container');
        const v = this.video;
        const spinner = document.getElementById('live-spinner');
        const playBtn = document.getElementById('live-play-btn');

        document.getElementById('live-close').onclick = () => Router.back();
        const toggle = () => (v.paused ? v.play().catch(() => {}) : v.pause());
        playBtn.onclick = toggle;
        v.onclick = toggle;

        v.onwaiting = () => spinner.classList.remove('hidden');
        v.onplaying = () => spinner.classList.add('hidden');
        v.onplay = () => { playBtn.innerHTML = '<i class="ph-fill ph-pause"></i>'; };
        v.onpause = () => { playBtn.innerHTML = '<i class="ph-fill ph-play"></i>'; };

        const slider = document.getElementById('live-vol-slider');
        slider.oninput = (e) => { v.volume = parseFloat(e.target.value); v.muted = v.volume === 0; };
        document.getElementById('live-mute-btn').onclick = () => {
            v.muted = !v.muted;
            slider.value = v.muted ? 0 : (v.volume || 1);
        };
        document.getElementById('live-fs-btn').onclick = () => {
            if (!document.fullscreenElement) wrapper.requestFullscreen().catch(() => {});
            else document.exitFullscreen().catch(() => {});
        };

        wrapper.onmousemove = () => {
            wrapper.style.cursor = 'default';
            ['live-controls', 'live-badge', 'live-close'].forEach((id) => {
                const el = document.getElementById(id);
                if (el) el.style.opacity = '1';
            });
            clearTimeout(this.hideTimer);
            if (!v.paused) {
                this.hideTimer = setTimeout(() => {
                    wrapper.style.cursor = 'none';
                    ['live-controls', 'live-badge', 'live-close'].forEach((id) => {
                        const el = document.getElementById(id);
                        if (el) el.style.opacity = '0';
                    });
                }, 3000);
            }
        };

        this._keyHandler = (e) => {
            const k = e.key.toLowerCase();
            if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
            else if (k === 'f') { e.preventDefault(); document.getElementById('live-fs-btn').click(); }
            else if (k === 'm') { e.preventDefault(); document.getElementById('live-mute-btn').click(); }
            else if (k === 'escape' && !document.fullscreenElement) Router.back();
        };
        document.addEventListener('keydown', this._keyHandler);
    }
};