window.Views = window.Views || {};

window.Views.channel = {
    activeId: '',
    isCustom: false,
    meta: {},
    inLibrary: false,

    async render(container, rawId) {
        this.activeId = decodeURIComponent(rawId);
        this.isCustom = !isNaN(this.activeId);
        this.meta = {};
        this.inLibrary = false;

        container.innerHTML = `
            <div class="details-page">
                <div class="det-hero" id="ch-hero-bg">
                    <div class="det-hero-fade"></div>
                    <div class="det-hero-content">
                        <img id="ch-logo" class="ch-logo" src="" alt="Logo do Canal">
                        <h1 id="ch-name"><i class="ph-light ph-circle-notch loadspin"></i></h1>
                        <div class="det-meta-row">
                            <span class="ch-live-pill">AO VIVO</span>
                            <span>TV / Canal</span>
                        </div>
                        <p class="det-desc" id="ch-desc">Carregando informações do canal...</p>
                        <div class="det-actions">
                            <button class="btn-pill-play" id="ch-play-btn">
                                <i class="ph-fill ph-play"></i> Assistir
                            </button>
                            <button class="det-circle-btn" id="ch-lib-btn" data-tooltip="Minha Lista">
                                <i class="ri-add-line"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Lista de Fontes direto na tela (mais prático no Desktop) -->
                <section class="det-section" style="max-width: 760px;">
                    <h2><i class="ph-fill ph-monitor-arrow-up"></i> Fontes Disponíveis</h2>
                    <div class="ch-sources-list" id="ch-sources-list">
                        <p class="muted-center"><i class="ph-light ph-circle-notch loadspin"></i> Buscando transmissões...</p>
                    </div>
                </section>
            </div>
        `;

        await this.loadChannelData();
        await this.checkLibrary();
        await this.loadSources();
    },

    async loadChannelData() {
        if (this.isCustom) {
            const res = await API.request('/api/canais-proprios');
            const canal = (res.ok && Array.isArray(res.data))
                ? res.data.find((c) => String(c.id) === String(this.activeId))
                : null;

            if (canal) {
                this.meta = {
                    id: String(canal.id),
                    name: canal.nome,
                    poster: canal.logo_url,
                    background: `https://placehold.co/1920x1080/141414/262626?text=${encodeURIComponent(canal.nome)}`,
                    watermark_url: canal.watermark_url,
                    exibir_watermark: canal.exibir_watermark,
                    type: 'tv'
                };
            }
        } else {
            const rawName = this.activeId.split(':').pop();
            const displayName = rawName.replace(/-/g, ' ').toUpperCase();
            const slug = rawName.toLowerCase();
            const suffixBR = slug.endsWith('-br') ? '' : '-br';

            this.meta = {
                id: this.activeId,
                name: displayName,
                poster: `https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/brazil/${slug}${suffixBR}.png`,
                background: `https://placehold.co/1920x1080/141414/262626?text=${encodeURIComponent(displayName)}`,
                type: 'tv'
            };
        }

        const nameEl = document.getElementById('ch-name');
        if (!nameEl) return;

        nameEl.innerText = this.meta.name || 'Canal Indisponível';
        document.getElementById('ch-hero-bg').style.backgroundImage = `url('${this.meta.background || ''}')`;
        document.getElementById('ch-desc').innerText = `Acompanhe a transmissão ao vivo de ${this.meta.name || 'TV'} 24 horas no Foooly Play.`;

        const logoImg = document.getElementById('ch-logo');
        logoImg.src = this.meta.poster || '';

        if (!this.isCustom) {
            logoImg.onerror = () => {
                const rawName = this.activeId.split(':').pop().toLowerCase();
                if (logoImg.src.includes('/brazil/')) {
                    const s = rawName.endsWith('-us') ? '' : '-us';
                    logoImg.src = `https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-states/${rawName}${s}.png`;
                } else if (logoImg.src.includes('/united-states/')) {
                    const s = rawName.endsWith('-uk') ? '' : '-uk';
                    logoImg.src = `https://raw.githubusercontent.com/tv-logo/tv-logos/refs/heads/main/countries/united-kingdom/${rawName}${s}.png`;
                } else {
                    logoImg.onerror = null;
                    logoImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(this.meta.name)}&background=random&color=fff&size=256`;
                }
            };
        }

        window.electronAPI?.updateDetails({
            name: this.meta.name || 'TV Ao Vivo',
            category: 'Canal de TV',
            coverUrl: this.meta.poster || 'icon'
        });
    },

    async checkLibrary() {
        const res = await API.request('/api/library');
        if (!res.ok) return;
        const lib = typeof res.data.library === 'string' ? JSON.parse(res.data.library) : (res.data.library || []);
        this.inLibrary = lib.some((i) => String(i.id) === String(this.meta.id));
        this.updateLibBtn();
    },

    updateLibBtn() {
        const btn = document.getElementById('ch-lib-btn');
        if (!btn) return;
        btn.innerHTML = this.inLibrary ? '<i class="ri-check-line"></i>' : '<i class="ri-add-line"></i>';
        btn.onclick = () => this.toggleLibrary();
    },

    async toggleLibrary() {
        const res = await API.request('/api/library');
        let lib = typeof res.data?.library === 'string' ? JSON.parse(res.data.library) : (res.data?.library || []);

        if (!this.inLibrary) {
            this.meta.poster = document.getElementById('ch-logo')?.src || this.meta.poster;
            lib.push(this.meta);
            this.inLibrary = true;
            UI.toast('Canal adicionado à Minha Lista', 'success');
        } else {
            lib = lib.filter((i) => String(i.id) !== String(this.meta.id));
            this.inLibrary = false;
            UI.toast('Canal removido da Minha Lista', 'info');
        }

        await API.request('/api/library', { method: 'POST', body: { library: lib } });
        this.updateLibBtn();
    },

    async loadSources() {
        const list = document.getElementById('ch-sources-list');
        const playBtn = document.getElementById('ch-play-btn');
        if (!list) return;

        if (this.isCustom) {
            const res = await API.request(`/api/canais-proprios/${this.activeId}/fontes`);
            const fontes = (res.ok && Array.isArray(res.data)) ? res.data : [];

            if (!fontes.length) {
                list.innerHTML = '<p class="muted-center">Nenhuma fonte configurada para este canal.</p>';
                return;
            }

            list.innerHTML = '';
            const openFonte = (fonte) => {
                localStorage.setItem('foooly_source_' + this.activeId, JSON.stringify({
                    grade_id: fonte.grade_id,
                    watermark_url: this.meta.watermark_url,
                    exibir_watermark_default: this.meta.exibir_watermark,
                    channel_name: this.meta.name,
                    channel_logo: this.meta.poster
                }));
                Router.navigate(`/player/${this.activeId}`);
            };

            playBtn.onclick = () => openFonte(fontes[0]);

            fontes.forEach((fonte) => {
                const btn = document.createElement('button');
                btn.className = 'ch-source-btn';
                btn.innerHTML = `
                    <div>
                        <strong>${fonte.qualidade}</strong>
                        <span>foooly Play</span>
                    </div>
                    <i class="ri-arrow-right-line"></i>
                `;
                btn.onclick = () => openFonte(fonte);
                list.appendChild(btn);
            });
            return;
        }

        // Canais de Addons (sem CORS via net.fetch)
        const installed = JSON.parse(localStorage.getItem('stremio_addons_v2')) || [];
        const encodedId = encodeURIComponent(this.activeId);

        const results = await Promise.all(installed.map(async (addon) => {
            if (!addon.active || addon.url.includes('cinemeta') || addon.url.includes('tmdb-addon')) return [];
            const base = addon.url.replace('/manifest.json', '');
            let data = await API.fetchExternal(`${base}/stream/tv/${encodedId}.json`);
            if (!data?.streams?.length) {
                data = await API.fetchExternal(`${base}/stream/channel/${encodedId}.json`);
            }
            return (data?.streams || []).map((s) => ({ ...s, addonName: addon.name }));
        }));

        const streams = results.flat().filter((s) => s.url);
        if (!document.getElementById('ch-sources-list')) return;

        if (!streams.length) {
            list.innerHTML = '<p class="muted-center">Nenhuma transmissão encontrada nos seus addons.</p>';
            return;
        }

        list.innerHTML = '';
        const openLive = (stream) => {
            const proxyHeaders =
                stream.behaviorHints?.proxyHeaders?.request ||
                stream.behaviorHints?.headers ||
                stream.headers ||
                null;

            localStorage.setItem('foooly_source_' + this.activeId, JSON.stringify({
                url: stream.url,
                headers: proxyHeaders,
                channel_name: this.meta.name,
                channel_logo: document.getElementById('ch-logo')?.src || this.meta.poster
            }));
            Router.navigate(`/live/${encodeURIComponent(this.activeId)}`);
        };

        playBtn.onclick = () => openLive(streams[0]);

        streams.forEach((stream) => {
            const btn = document.createElement('button');
            btn.className = 'ch-source-btn';
            btn.innerHTML = `
                <div>
                    <strong>${(stream.name || 'Transmissão Ao Vivo').replace(/\n/g, ' • ')}</strong>
                    <span>${(stream.title || stream.addonName || '').replace(/\n/g, ' • ')}</span>
                </div>
                <i class="ri-arrow-right-line"></i>
            `;
            btn.onclick = () => openLive(stream);
            list.appendChild(btn);
        });
    }
};