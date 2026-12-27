window.Views = window.Views || {};

window.Views.library = {
    items: [],

    async render(container) {
        window.electronAPI?.setPage('library');

        container.innerHTML = `
            <div class="library-page">
                <h1>Minha Lista</h1>
                <div id="library-grid" class="lib-grid">
                    <div class="muted-center" style="grid-column: 1 / -1;"><i class="ph-light ph-circle-notch loadspin" style="font-size:2.5rem;"></i></div>
                </div>
            </div>
        `;

        const closeMenus = () => document.querySelectorAll('.lib-menu').forEach((m) => m.classList.add('hidden'));
        document.addEventListener('click', closeMenus);
        Router.onLeave(() => document.removeEventListener('click', closeMenus));

        await this.load();
    },

    async load() {
        const grid = document.getElementById('library-grid');
        if (!grid) return;

        const res = await API.request('/api/library');
        if (!res.ok) {
            grid.innerHTML = '<div class="muted-center" style="grid-column:1/-1;">Erro ao carregar sua lista.</div>';
            return;
        }

        this.items = typeof res.data.library === 'string'
            ? JSON.parse(res.data.library)
            : (res.data.library || []);

        if (!this.items.length) {
            grid.innerHTML = `
                <div class="muted-center" style="grid-column:1/-1; padding: 60px 20px;">
                    <i class="ri-bookmark-line" style="font-size:3rem; display:block; margin-bottom:10px;"></i>
                    Sua lista está vazia.
                </div>
            `;
            return;
        }

        grid.innerHTML = '';
        this.items.forEach((item) => {
            const isTv = item.type === 'tv' || item.type === 'channel';
            const detailsPath = isTv ? `/channel/${item.id}` : `/details/${item.id}`;
            const watchPath = isTv ? `/channel/${item.id}` : `/watch/${item.id}`;

            const card = document.createElement('div');
            card.className = `lib-card ${isTv ? 'is-tv' : ''}`;
            card.innerHTML = `
                <img src="${item.poster || item.background || ''}" loading="lazy" alt="${item.name || ''}">
                <button class="cw-options-btn"><i class="ri-more-2-fill"></i></button>
                <div class="cw-dropdown lib-menu hidden">
                    <button class="cw-dropdown-item" data-act="watch"><i class="ph-fill ph-play"></i> Assistir</button>
                    <button class="cw-dropdown-item" data-act="details"><i class="ph-fill ph-info"></i> Detalhes</button>
                    <button class="cw-dropdown-item danger" data-act="remove"><i class="ph-fill ph-trash"></i> Remover</button>
                </div>
                <div class="lib-overlay"><span>${item.name || 'Sem título'}</span></div>
            `;

            const menuBtn = card.querySelector('.cw-options-btn');
            const menu = card.querySelector('.lib-menu');

            menuBtn.onclick = (e) => {
                e.stopPropagation();
                document.querySelectorAll('.lib-menu').forEach((m) => { if (m !== menu) m.classList.add('hidden'); });
                menu.classList.toggle('hidden');
            };

            card.querySelector('[data-act="watch"]').onclick = (e) => { e.stopPropagation(); Router.navigate(watchPath); };
            card.querySelector('[data-act="details"]').onclick = (e) => { e.stopPropagation(); Router.navigate(detailsPath); };
            card.querySelector('[data-act="remove"]').onclick = async (e) => {
                e.stopPropagation();
                this.items = this.items.filter((i) => String(i.id) !== String(item.id));
                await API.request('/api/library', { method: 'POST', body: { library: this.items } });
                UI.toast('Removido da Minha Lista', 'info');
                this.load();
            };

            card.onclick = () => Router.navigate(detailsPath);
            grid.appendChild(card);
        });
    }
};