window.Views = window.Views || {};

window.Views.all = {
    catalogUrl: '',
    skip: 0,
    loading: false,

    async render(container, query = {}) {
        this.catalogUrl = query.url || '';
        this.skip = 0;
        this.loading = false;

        container.innerHTML = `
            <div class="library-page">
                <h1>${query.title || 'Catálogo'}</h1>
                <div id="all-grid" class="all-grid"></div>
                <div style="text-align:center; padding: 24px;">
                    <div id="all-loader"><i class="ph-light ph-circle-notch loadspin" style="font-size:2.2rem;"></i></div>
                    <button id="all-more-btn" class="btn-outline hidden">Carregar mais</button>
                </div>
            </div>
        `;

        document.getElementById('all-more-btn').onclick = () => this.fetchPage();
        await this.fetchPage(true);
    },

    async fetchPage(isFirst = false) {
        if (this.loading || !this.catalogUrl) return;
        this.loading = true;

        const grid = document.getElementById('all-grid');
        const loader = document.getElementById('all-loader');
        const moreBtn = document.getElementById('all-more-btn');

        loader.classList.remove('hidden');
        moreBtn.classList.add('hidden');

        const isProprietary = this.catalogUrl.includes('/api/canais-proprios');
        let metas = [];

        if (isProprietary) {
            const res = await API.request('/api/canais-proprios');
            if (res.ok && Array.isArray(res.data)) {
                metas = res.data.map((c) => ({ id: c.id, name: c.nome, poster: c.logo_url, type: 'channel' }));
            }
        } else {
            const url = this.skip > 0
                ? this.catalogUrl.replace('.json', `/skip=${this.skip}.json`)
                : this.catalogUrl;
            const data = await API.fetchExternal(url);
            metas = data?.metas || [];
        }

        if (!document.body.contains(grid)) return;

        if (!metas.length && isFirst) {
            grid.innerHTML = '<p class="muted-center" style="grid-column:1/-1;">Nenhum título encontrado.</p>';
        } else {
            metas.forEach((meta) => {
                const isTv = meta.type === 'tv' || meta.type === 'channel';
                const img = meta.poster || meta.logo || meta.background || '';
                const card = document.createElement('div');

                if (isTv) {
                    card.className = 'tv-card';
                    card.style.minWidth = 'unset';
                    card.innerHTML = `<img src="${img}" loading="lazy"><span class="tv-card-label">${meta.name || meta.title}</span>`;
                    card.onclick = () => Router.navigate(`/channel/${meta.id}`);
                } else {
                    card.className = 'poster-card';
                    card.style.width = '100%';
                    card.style.minWidth = 'unset';
                    card.innerHTML = `<img src="${img}" loading="lazy" alt="${meta.name || ''}">`;
                    card.onclick = () => Router.navigate(`/details/${meta.id}`);
                }
                grid.appendChild(card);
            });

            this.skip += metas.length;
            if (metas.length > 0 && !isProprietary) moreBtn.classList.remove('hidden');
        }

        loader.classList.add('hidden');
        this.loading = false;
    }
};