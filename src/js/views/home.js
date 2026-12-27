window.Views = window.Views || {};

window.Views.home = {
    heroTimer: null,

    render(container) {
        window.electronAPI?.setPage('home');

        container.innerHTML = `
            <div class="home-page">
                <div class="hero-banner" id="hero-banner">
                    <div class="hero-gradient"></div>
                    <div class="hero-content">
                        <h1 id="hero-title"><i class="ph-light ph-circle-notch loadspin"></i></h1>
                        <p id="hero-desc">Carregando catálogo...</p>
                        <div class="hero-actions">
                            <button id="hero-play" class="btn-pill-play"><i class="ri-play-fill"></i> Assistir</button>
                            <button id="hero-info" class="btn-pill-info"><i class="ri-information-2-fill"></i> Detalhes</button>
                        </div>
                    </div>
                </div>

                <section id="continue-watching-section" class="hidden"></section>
                <div id="home-rows"></div>
            </div>
        `;

        const closeDropdowns = () => {
            document.querySelectorAll('.cw-dropdown').forEach((m) => m.classList.add('hidden'));
        };
        document.addEventListener('click', closeDropdowns);

        Router.onLeave(() => {
            if (this.heroTimer) {
                clearInterval(this.heroTimer);
                this.heroTimer = null;
            }
            document.removeEventListener('click', closeDropdowns);
        });

        this.loadContinueWatching();
        this.loadCustomChannels();
        this.loadCatalogs();
    },

    async loadContinueWatching() {
        const res = await API.request('/api/progress');
        const section = document.getElementById('continue-watching-section');
        if (!res.ok || !section) return;

        const list = res.data?.progress || [];
        if (!list.length) {
            section.classList.add('hidden');
            return;
        }

        section.classList.remove('hidden');
        section.className = 'row-container';
        section.innerHTML = `
            <div class="row-header"><h2 class="row-title">Continue Assistindo</h2></div>
            <div class="slider-wrapper">
                <button class="slider-arrow left"><i class="ri-arrow-left-s-line"></i></button>
                <div class="row-slider" id="cw-list"></div>
                <button class="slider-arrow right visible"><i class="ri-arrow-right-s-line"></i></button>
            </div>
        `;

        const track = document.getElementById('cw-list');
        list.forEach((item) => {
            const percent = Math.min(100, (item.currentTime / (item.duration || 1)) * 100);
            const minsLeft = Math.max(1, Math.floor((item.duration - item.currentTime) / 60));

            const card = document.createElement('div');
            card.className = 'cw-card';
            card.style.backgroundImage = `url('${item.thumbnail}')`;
            card.innerHTML = `
                <div class="cw-gradient"></div>
                <button class="cw-options-btn"><i class="ri-more-2-fill"></i></button>
                <div class="cw-dropdown hidden">
                    <button class="cw-dropdown-item" data-act="play"><i class="ph-fill ph-play"></i> Assistir</button>
                    <button class="cw-dropdown-item" data-act="restart"><i class="ph-bold ph-arrow-counter-clockwise"></i> Recomeçar</button>
                    <button class="cw-dropdown-item" data-act="details"><i class="ph-fill ph-info"></i> Detalhes</button>
                    <button class="cw-dropdown-item danger" data-act="delete"><i class="ph-fill ph-trash"></i> Excluir</button>
                </div>
                <div class="cw-info">
                    <h3>${item.title}</h3>
                    ${item.subtitle ? `<p>${item.subtitle}</p>` : ''}
                    <div class="cw-bar"><div class="cw-bar-fill" style="width:${percent}%"></div></div>
                    <span class="cw-left">Faltam ${minsLeft} min</span>
                </div>
            `;

            const menuBtn = card.querySelector('.cw-options-btn');
            const dropdown = card.querySelector('.cw-dropdown');

            menuBtn.onclick = (e) => {
                e.stopPropagation();
                document.querySelectorAll('.cw-dropdown').forEach((m) => { if (m !== dropdown) m.classList.add('hidden'); });
                dropdown.classList.toggle('hidden');
            };

            card.querySelector('[data-act="play"]').onclick = (e) => { e.stopPropagation(); Router.navigate(`/watch/${item.streamId}`); };
            card.querySelector('[data-act="restart"]').onclick = (e) => { e.stopPropagation(); Router.navigate(`/watch/${item.streamId}?restart=true`); };
            card.querySelector('[data-act="details"]').onclick = (e) => { e.stopPropagation(); Router.navigate(`/details/${item.baseId}`); };
            card.querySelector('[data-act="delete"]').onclick = async (e) => {
                e.stopPropagation();
                await API.request('/api/progress/delete', { method: 'POST', body: { baseId: item.baseId } });
                this.loadContinueWatching();
            };

            card.onclick = () => Router.navigate(`/watch/${item.streamId}`);
            track.appendChild(card);
        });

        this.bindSlider(section);
    },

    async loadCustomChannels() {
        const res = await API.request('/api/canais-proprios');
        const rowsContainer = document.getElementById('home-rows');
        if (!res.ok || !Array.isArray(res.data) || !res.data.length || !rowsContainer) return;

        const metas = res.data.map((c) => ({
            id: c.id,
            name: c.nome,
            poster: c.logo_url,
            type: 'tv'
        }));

        const holder = document.createElement('div');
        rowsContainer.prepend(holder);
        this.renderRow('Canais de TV', metas, holder, '/api/canais-proprios');
    },

    async loadCatalogs() {
        const rowsContainer = document.getElementById('home-rows');
        if (!rowsContainer) return;

        let catalogsConfig = [];
        const cachedConfig = sessionStorage.getItem('home_catalogs_config');

        if (cachedConfig) {
            catalogsConfig = JSON.parse(cachedConfig);
        } else {
            catalogsConfig = [
                { title: 'Filmes de Sucesso', url: 'https://v3-cinemeta.strem.io/catalog/movie/top.json' },
                { title: 'Séries em Alta', url: 'https://v3-cinemeta.strem.io/catalog/series/top.json' },
                { title: 'Animes Populares', url: 'https://anime-kitsu.strem.fun/catalog/series/kitsu-anime-trending.json' },
                { title: 'Terror e Suspense', url: 'https://v3-cinemeta.strem.io/catalog/movie/top/genre=horror.json' },
                { title: 'Ação e Aventura', url: 'https://v3-cinemeta.strem.io/catalog/movie/top/genre=Action.json' },
                { title: 'Dramas', url: 'https://v3-cinemeta.strem.io/catalog/movie/top/genre=drama.json' },
                { title: 'Séries de Terror e Suspense', url: 'https://v3-cinemeta.strem.io/catalog/series/top/genre=horror.json' },
                { title: 'Séries de Mistério', url: 'https://v3-cinemeta.strem.io/catalog/series/top/genre=mistery.json' }
            ];

            // Garante que os addons sincronizados na conta sejam carregados mesmo no primeiro acesso
            let installedAddons = JSON.parse(localStorage.getItem('stremio_addons_v2')) || [];
            if (!installedAddons.length) {
                const resAddons = await API.request('/api/addons');
                if (resAddons.ok && Array.isArray(resAddons.data?.addons) && resAddons.data.addons.length) {
                    installedAddons = resAddons.data.addons;
                    localStorage.setItem('stremio_addons_v2', JSON.stringify(installedAddons));
                }
            }

            const customAddons = installedAddons.filter(
                (a) => a.active !== false && !a.url.includes('cinemeta') && !a.url.includes('anime-kitsu')
            );

            const addonPromises = customAddons.map(async (addon) => {
                try {
                    const manifest = await API.fetchExternal(addon.url);
                    if (!manifest?.catalogs?.length) return [];

                    // Ignora catálogos que exigem busca obrigatória (search isRequired)
                    const browseable = manifest.catalogs.filter(
                        (cat) => !cat.extra?.some((e) => e.name === 'search' && e.isRequired)
                    );

                    const picked = [...browseable].sort(() => 0.5 - Math.random()).slice(0, 2);
                    const baseUrl = addon.url.replace('/manifest.json', '');

                    return picked.map((cat) => ({
                        title: cat.name ? cat.name : (cat.type === 'movie' ? 'Filmes' : 'Séries'),
                        url: `${baseUrl}/catalog/${cat.type}/${cat.id}.json`
                    }));
                } catch {
                    return [];
                }
            });

            const dynamicResults = await Promise.all(addonPromises);
            dynamicResults.flat().forEach((cat) => catalogsConfig.push(cat));

            const firstCat = catalogsConfig.shift();
            catalogsConfig = catalogsConfig.sort(() => 0.5 - Math.random());
            catalogsConfig.unshift(firstCat);

            sessionStorage.setItem('home_catalogs_config', JSON.stringify(catalogsConfig));
        }

        if (!document.body.contains(rowsContainer)) return;

        let heroReady = false;

        catalogsConfig.forEach((cat) => {
            const placeholder = document.createElement('div');
            rowsContainer.appendChild(placeholder);

            API.fetchExternal(cat.url).then((data) => {
                if (!document.body.contains(placeholder)) return;

                const metas = data?.metas || [];
                if (!metas.length) {
                    placeholder.remove();
                    return;
                }

                if (!heroReady) {
                    const heroItems = metas.filter((m) => m.background).slice(0, 6);
                    if (heroItems.length) {
                        heroReady = true;
                        this.initHero(heroItems);
                    }
                }

                this.renderRow(cat.title, metas.slice(0, 24), placeholder, cat.url);
            });
        });
    },

    initHero(items) {
        const banner = document.getElementById('hero-banner');
        if (!banner) return;

        let idx = 0;
        const apply = (i) => {
            const item = items[i];
            if (!document.getElementById('hero-banner')) return;
            banner.style.backgroundImage = `url('${item.background || item.poster}')`;
            document.getElementById('hero-title').innerText = item.name;
            document.getElementById('hero-desc').innerText = item.description || '';

            const target = (item.type === 'tv' || item.type === 'channel')
                ? `/channel/${item.id}`
                : `/details/${item.id}`;

            document.getElementById('hero-play').onclick = () => Router.navigate(target);
            document.getElementById('hero-info').onclick = () => Router.navigate(target);
        };

        apply(0);
        if (items.length > 1) {
            this.heroTimer = setInterval(() => {
                idx = (idx + 1) % items.length;
                apply(idx);
            }, 10000);
        }
    },

    renderRow(title, metas, placeholder, catUrl) {
        const row = document.createElement('section');
        row.className = 'row-container';
        row.innerHTML = `
            <div class="row-header">
                <h3 class="row-title">${title}</h3>
                <a class="row-see-all">Ver tudo <i class="ri-arrow-right-s-line"></i></a>
            </div>
            <div class="slider-wrapper">
                <button class="slider-arrow left"><i class="ri-arrow-left-s-line"></i></button>
                <div class="row-slider"></div>
                <button class="slider-arrow right visible"><i class="ri-arrow-right-s-line"></i></button>
            </div>
        `;

        row.querySelector('.row-see-all').onclick = () => {
            Router.navigate(`/all?title=${encodeURIComponent(title)}&url=${encodeURIComponent(catUrl)}`);
        };

        const slider = row.querySelector('.row-slider');
        metas.forEach((meta) => {
            const isTv = meta.type === 'tv' || meta.type === 'channel';
            const img = meta.poster || meta.logo || meta.background;
            const card = document.createElement('div');

            if (isTv) {
                card.className = 'tv-card';
                card.innerHTML = `<img src="${img}" loading="lazy" alt=""><span class="tv-card-label">${meta.name || meta.title}</span>`;
                card.onclick = () => Router.navigate(`/channel/${meta.id}`);
            } else {
                card.className = 'poster-card';
                card.innerHTML = `<img src="${img}" loading="lazy" alt="${meta.name || ''}">`;
                card.onclick = () => Router.navigate(`/details/${meta.id}`);
            }
            slider.appendChild(card);
        });

        this.bindSlider(row);
        placeholder.replaceWith(row);
    },

    bindSlider(rowEl) {
        const slider = rowEl.querySelector('.row-slider');
        const left = rowEl.querySelector('.slider-arrow.left');
        const right = rowEl.querySelector('.slider-arrow.right');

        left.onclick = () => slider.scrollBy({ left: -750, behavior: 'smooth' });
        right.onclick = () => slider.scrollBy({ left: 750, behavior: 'smooth' });

        slider.addEventListener('scroll', () => {
            left.classList.toggle('visible', slider.scrollLeft > 10);
        });
    }
};