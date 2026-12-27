window.Views = window.Views || {};

window.Views.search = {
    allResults: [],
    currentQuery: '',

    GENRES: [
        { label: 'Ação', param: 'Action', icon: 'ph-fill ph-bomb' },
        { label: 'Comédia', param: 'Comedy', icon: 'ph-fill ph-smiley' },
        { label: 'Drama', param: 'Drama', icon: 'ph-fill ph-film-slate' },
        { label: 'Ficção', param: 'Sci-Fi', icon: 'ph-fill ph-rocket-launch' },
        { label: 'Terror', param: 'Horror', icon: 'ph-fill ph-ghost' },
        { label: 'Romance', param: 'Romance', icon: 'ph-fill ph-heart' },
        { label: 'Animação', param: 'Animation', icon: 'ph-fill ph-palette' },
        { label: 'Aventura', param: 'Adventure', icon: 'ph-fill ph-compass' },
        { label: 'Documentário', param: 'Documentary', icon: 'ph-fill ph-video-camera' },
        { label: 'Fantasia', param: 'Fantasy', icon: 'ph-fill ph-magic-wand' }
    ],

    async render(container, query = '') {
        window.electronAPI?.setPage('searching');
        this.currentQuery = (query || '').trim();
        this.allResults = [];

        container.innerHTML = `
            <div class="search-page">
                <form class="search-form" id="spa-search-form">
                    <i class="ph-bold ph-magnifying-glass search-icon"></i>
                    <input type="text" id="spa-search-input" value="${this.currentQuery.replace(/"/g, '&quot;')}" placeholder="Pesquise por filmes, séries, animes, canais ou gêneros..." autocomplete="off">
                    <button type="submit" class="btn-accent">Buscar</button>
                </form>

                <div class="genres-strip" id="genres-strip">
                    ${this.GENRES.map((g) => `
                        <button class="genre-chip ${this.currentQuery.toLowerCase() === g.param.toLowerCase() ? 'active' : ''}" data-genre="${g.param}">
                            <i class="${g.icon}"></i> <span>${g.label}</span>
                        </button>
                    `).join('')}
                </div>

                ${this.currentQuery ? `<h2 class="search-heading">Resultados para: "${this.currentQuery}"</h2>` : ''}

                <div id="top-result-box" class="top-result-box hidden">
                    <div class="top-tabs">
                        <button class="top-tab-btn active" data-filter="all">Melhor resultado</button>
                        <button class="top-tab-btn" data-filter="movie">Filme</button>
                        <button class="top-tab-btn" data-filter="series">Série</button>
                        <button class="top-tab-btn" data-filter="anime">Anime</button>
                        <button class="top-tab-btn" data-filter="tv">TV</button>
                    </div>
                    <div id="top-result-card" class="top-result-card"></div>
                </div>

                <div id="search-results">
                    <div class="muted-center"><i class="ph-light ph-circle-notch loadspin" style="font-size:2.5rem;"></i></div>
                </div>

                <div id="third-party-loader" class="muted-center hidden" style="padding: 12px;">
                    <i class="ph-light ph-circle-notch loadspin"></i> Buscando canais nos addons...
                </div>
            </div>
        `;

        const input = document.getElementById('spa-search-input');
        if (!this.currentQuery) input.focus();

        document.getElementById('spa-search-form').onsubmit = (e) => {
            e.preventDefault();
            const q = input.value.trim();
            Router.navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
        };

        document.querySelectorAll('.genre-chip').forEach((btn) => {
            btn.onclick = () => Router.navigate(`/search?q=${encodeURIComponent(btn.dataset.genre)}`);
        });

        document.querySelectorAll('.top-tab-btn').forEach((btn) => {
            btn.onclick = () => {
                document.querySelectorAll('.top-tab-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderTopResult(btn.dataset.filter);
            };
        });

        const resultsEl = document.getElementById('search-results');
        if (!this.currentQuery) {
            resultsEl.innerHTML = '';
            return this.loadRecommendations(resultsEl, 'O que assistir hoje?');
        }

        await this.executeSearch(resultsEl);
    },

    async executeSearch(container) {
        const qEnc = encodeURIComponent(this.currentQuery);
        const qLow = this.currentQuery.toLowerCase();

        const [movies, series, animes, propRes] = await Promise.all([
            API.fetchExternal(`https://v3-cinemeta.strem.io/catalog/movie/top/search=${qEnc}.json`),
            API.fetchExternal(`https://v3-cinemeta.strem.io/catalog/series/top/search=${qEnc}.json`),
            API.fetchExternal(`https://anime-kitsu.strem.fun/catalog/series/kitsu-anime-list/search=${qEnc}.json`),
            API.request('/api/canais-proprios')
        ]);

        if (!document.body.contains(container)) return;

        const propChannels = (propRes.ok && Array.isArray(propRes.data))
            ? propRes.data
                .filter((c) => c.nome.toLowerCase().includes(qLow))
                .map((c) => ({ id: c.id, name: c.nome, poster: c.logo_url, type: 'channel' }))
            : [];

        const mList = movies?.metas || [];
        const sList = series?.metas || [];
        const aList = animes?.metas || [];

        this.allResults = [...propChannels, ...mList, ...sList, ...aList];
        container.innerHTML = '';

        let foundMain = false;
        if (propChannels.length) { this.appendRow('Canais Próprios', propChannels, container); foundMain = true; }
        if (mList.length) { this.appendRow('Filmes', mList, container); foundMain = true; }
        if (sList.length) { this.appendRow('Séries', sList, container); foundMain = true; }
        if (aList.length) { this.appendRow('Animes', aList, container); foundMain = true; }

        this.renderTopResult('all');

        // Busca em addons de TV de terceiros
        const loader = document.getElementById('third-party-loader');
        loader?.classList.remove('hidden');

        const addons = (JSON.parse(localStorage.getItem('stremio_addons_v2')) || [])
            .filter((a) => a.active && !a.url.includes('cinemeta') && !a.url.includes('anime-kitsu'));

        const tpResults = await Promise.all(addons.map(async (addon) => {
            const manifest = await API.fetchExternal(addon.url);
            if (!manifest?.catalogs) return [];
            const tvCats = manifest.catalogs.filter(
                (c) => (c.type === 'tv' || c.type === 'channel') && c.extra?.some((e) => e.name === 'search')
            );
            const base = addon.url.replace('/manifest.json', '');
            const hits = await Promise.all(tvCats.map(async (cat) => {
                const data = await API.fetchExternal(`${base}/catalog/${cat.type}/${cat.id}/search=${qEnc}.json`);
                return data?.metas || [];
            }));
            return hits.flat();
        }));

        loader?.classList.add('hidden');
        if (!document.body.contains(container)) return;

        const uniqueTp = Array.from(new Map(tpResults.flat().map((i) => [i.id, i])).values());
        if (uniqueTp.length) {
            this.allResults.push(...uniqueTp);
            const activeTab = document.querySelector('.top-tab-btn.active')?.dataset.filter || 'all';
            this.renderTopResult(activeTab);
            this.appendRow('Canais de Terceiros', uniqueTp, container);
        } else if (!foundMain) {
            document.getElementById('top-result-box')?.classList.add('hidden');
            container.innerHTML = `
                <div class="muted-center" style="margin: 24px 0 36px;">
                    <h3 style="color:#fff; margin:0 0 6px;">Nada encontrado para "${this.currentQuery}"</h3>
                    <p style="margin:0;">Confira algumas recomendações em alta:</p>
                </div>
            `;
            this.loadRecommendations(container);
        }
    },

    renderTopResult(filter = 'all') {
        const box = document.getElementById('top-result-box');
        const card = document.getElementById('top-result-card');
        if (!box || !card) return;

        if (!this.allResults.length) return box.classList.add('hidden');

        let pool = this.allResults;
        if (filter !== 'all') {
            pool = filter === 'tv'
                ? this.allResults.filter((r) => r.type === 'tv' || r.type === 'channel')
                : this.allResults.filter((r) => r.type === filter);
        }

        box.classList.remove('hidden');
        if (!pool.length) {
            card.innerHTML = `<p class="muted" style="margin:0;">Nenhum resultado nesta categoria.</p>`;
            card.onclick = null;
            return;
        }

        const qLow = this.currentQuery.toLowerCase();
        const top = filter === 'all'
            ? (pool.find((r) => (r.name || r.title || '').toLowerCase() === qLow) || pool[0])
            : pool[0];

        const isTv = top.type === 'tv' || top.type === 'channel';
        const img = top.poster || top.logo || top.background || '';
        const typeLabel = isTv ? 'Canal de TV' : top.type === 'series' ? 'Série' : top.type === 'anime' ? 'Anime' : 'Filme';

        card.innerHTML = `
            <img src="${img}" class="${isTv ? 'top-thumb-tv' : 'top-thumb-poster'}" loading="lazy">
            <div>
                <h2>${top.name || top.title}</h2>
                <span class="stg-tag">${typeLabel}</span>
            </div>
        `;
        card.onclick = () => Router.navigate(isTv ? `/channel/${top.id}` : `/details/${top.id}`);
    },

    async loadRecommendations(container, heading = null) {
        if (heading) {
            const h = document.createElement('h2');
            h.className = 'search-heading';
            h.innerText = heading;
            container.appendChild(h);
        }

        const [m, s, a] = await Promise.all([
            API.fetchExternal('https://v3-cinemeta.strem.io/catalog/movie/top.json'),
            API.fetchExternal('https://v3-cinemeta.strem.io/catalog/series/top.json'),
            API.fetchExternal('https://anime-kitsu.strem.fun/catalog/series/kitsu-anime-trending.json')
        ]);

        if (!document.body.contains(container)) return;
        if (m?.metas?.length) this.appendRow('Filmes Populares', m.metas.slice(0, 18), container);
        if (s?.metas?.length) this.appendRow('Séries em Alta', s.metas.slice(0, 18), container);
        if (a?.metas?.length) this.appendRow('Animes Populares', a.metas.slice(0, 18), container);
    },

    appendRow(title, metas, container) {
        const placeholder = document.createElement('div');
        container.appendChild(placeholder);
        Views.home.renderRow(title, metas, placeholder, '');
        // Esconde o "Ver tudo" em linhas de busca
        const seeAll = container.lastElementChild?.querySelector('.row-see-all');
        if (seeAll) seeAll.remove();
    }
};