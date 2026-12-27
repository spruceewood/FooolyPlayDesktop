window.DevManager = {
    enabled: false,
    currentPath: '/',
    executedGlobalJs: new Set(),

    PAGES: [
        { value: 'all', label: 'No app inteiro' },
        { value: 'home.js', label: 'Apenas na página Início' },
        { value: 'watch.js', label: 'Apenas na página Assistir' },
        { value: 'details.js', label: 'Apenas na página Detalhes' },
        { value: 'search.js', label: 'Apenas na página Pesquisar' },
        { value: 'library.js', label: 'Apenas na página Biblioteca' },
        { value: 'profile.js', label: 'Apenas na página Perfil' },
        { value: 'channel.js', label: 'Apenas na página Canal' },
        { value: 'player.js', label: 'Apenas na página Player' },
        { value: 'live.js', label: 'Apenas na página Assistir TV' },
        { value: 'all.js', label: 'Apenas na página Todos' },
        { value: 'settings.js', label: 'Apenas na página Configurações' },
        { value: 'subtitles.js', label: 'Apenas na página Legendas' }
    ],

    init(isEnabled) {
        this.enabled = Boolean(isEnabled);
    },

    setDevMode(isEnabled) {
        this.enabled = Boolean(isEnabled);
        if (!this.enabled) {
            this.clearAllCss();
            this.executedGlobalJs.clear();
        } else {
            this.applyForRoute(this.currentPath);
        }
    },

    getPageFromPath(pathname) {
        if (pathname === '/') return 'home.js';
        if (pathname.startsWith('/watch/')) return 'watch.js';
        if (pathname.startsWith('/details/')) return 'details.js';
        if (pathname === '/search') return 'search.js';
        if (pathname === '/library') return 'library.js';
        if (pathname.startsWith('/profile/')) return 'profile.js';
        if (pathname.startsWith('/channel/')) return 'channel.js';
        if (pathname.startsWith('/player/')) return 'player.js';
        if (pathname.startsWith('/live/')) return 'live.js';
        if (pathname === '/all') return 'all.js';
        if (pathname === '/settings') return 'settings.js';
        if (pathname === '/settings/subtitles') return 'subtitles.js';
        return '';
    },

    getCssList() {
        try { return JSON.parse(localStorage.getItem('foooly_dev_css')) || []; }
        catch { return []; }
    },

    saveCssList(list) {
        localStorage.setItem('foooly_dev_css', JSON.stringify(list));
        this.applyCss(this.currentPath);
    },

    getJsList() {
        try { return JSON.parse(localStorage.getItem('foooly_dev_js')) || []; }
        catch { return []; }
    },

    saveJsList(list) {
        localStorage.setItem('foooly_dev_js', JSON.stringify(list));
    },

    clearAllCss() {
        document.querySelectorAll('style[data-dev-css]').forEach((el) => el.remove());
    },

    applyCss(pathname) {
        this.clearAllCss();
        if (!this.enabled) return;

        const page = this.getPageFromPath(pathname);
        const list = this.getCssList();

        list.forEach((item) => {
            if (item.active === false) return;
            if (item.scope !== 'all' && item.scope !== page) return;

            const style = document.createElement('style');
            style.setAttribute('data-dev-css', item.id);
            style.textContent = item.code || '';
            document.head.appendChild(style);
        });
    },

    applyJs(pathname) {
        if (!this.enabled) return;

        const page = this.getPageFromPath(pathname);
        const list = this.getJsList();

        list.forEach((item) => {
            if (item.active === false || !item.code?.trim()) return;

            const isGlobal = item.scope === 'all';
            if (!isGlobal && item.scope !== page) return;

            if (isGlobal && this.executedGlobalJs.has(item.id)) return;

            try {
                const fn = new Function(item.code);
                fn();
                if (isGlobal) this.executedGlobalJs.add(item.id);
            } catch (err) {
                console.error(`[DevJS "${item.name}"] Erro:`, err);
                UI.toast(`Erro no script "${item.name}": ${err.message}`, 'error', 4000);
            }
        });
    },

    applyForRoute(pathname) {
        this.currentPath = pathname;
        this.applyCss(pathname);
        requestAnimationFrame(() => this.applyJs(pathname));
    }
};