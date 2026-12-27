window.Views = window.Views || {};

window.Router = {
    historyStack: [],
    historyIndex: -1,
    cleanups: [],
    inboxInterval: null,
    notifications: [],
    inboxTab: 'all',

    onLeave(fn) {
        if (typeof fn === 'function') this.cleanups.push(fn);
    },

    runCleanups() {
        while (this.cleanups.length) {
            try { this.cleanups.pop()(); } catch (e) { console.error(e); }
        }
    },

    async init() {
        document.getElementById('win-min').onclick = () => window.electronAPI.minimize();
        document.getElementById('win-max').onclick = () => window.electronAPI.maximize();
        document.getElementById('win-close').onclick = () => window.electronAPI.close();

        document.getElementById('btn-back').onclick = () => this.back();
        document.getElementById('btn-forward').onclick = () => this.forward();

        const cfg = await window.electronAPI.getAppConfig();
        document.body.classList.toggle('eco-mode', Boolean(cfg.ecoMode));
        DevManager.init(Boolean(cfg.devMode));

        window.electronAPI.onNavigate((route) => this.navigate(route));

        this.initInboxUI();

        await API.checkSession();
        this.updateShellUser();

        if (API.user) {
            this.navigate('/');
        } else {
            this.navigate('/login');
        }
    },

    updateShellUser() {
        const inboxEl = document.getElementById('shell-inbox');
        const profileBtn = document.getElementById('sidebar-profile-btn');
        const avatarImg = document.getElementById('sidebar-avatar');

        if (API.user) {
            inboxEl.classList.remove('hidden');
            profileBtn.classList.remove('hidden');
            avatarImg.src = API.user.avatar_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(API.user.username)}&background=random`;
            profileBtn.onclick = () => this.navigate(`/profile/${API.user.username}`);
            this.startInboxPolling();
        } else {
            inboxEl.classList.add('hidden');
            profileBtn.classList.add('hidden');
            if (this.inboxInterval) {
                clearInterval(this.inboxInterval);
                this.inboxInterval = null;
            }
        }
    },

    navigate(path, push = true) {
        const loader = document.getElementById('spa-loader');
        loader.style.width = '45%';

        this.runCleanups();

        if (push) {
            this.historyStack = this.historyStack.slice(0, this.historyIndex + 1);
            this.historyStack.push(path);
            this.historyIndex = this.historyStack.length - 1;
        }

        const [pathname, queryString] = path.split('?');
        const query = Object.fromEntries(new URLSearchParams(queryString || ''));

        const isAuth = pathname === '/login' || pathname === '/register';
        const isPlayer = pathname.startsWith('/watch/') || pathname.startsWith('/player/') || pathname.startsWith('/live/');
        document.body.classList.toggle('no-sidebar', isAuth || isPlayer);
        document.body.classList.toggle('fullscreen-player', isPlayer);

        document.querySelectorAll('.side-item').forEach((btn) => {
            const route = btn.getAttribute('data-route');
            btn.classList.toggle('active', route === pathname);
        });

        const viewContainer = document.getElementById('app-view');
        viewContainer.scrollTop = 0;

        // Roteamento
        if (pathname === '/login') {
            Views.auth.renderLogin(viewContainer);
        } else if (pathname === '/register') {
            Views.auth.renderRegister(viewContainer);
        } else if (!API.user) {
            return this.navigate('/login', false);
        } else if (pathname === '/') {
            Views.home.render(viewContainer);
        } else if (pathname.startsWith('/details/') && Views.details) {
            Views.details.render(viewContainer, pathname.replace('/details/', ''));
        } else if (pathname === '/all' && Views.all) {
            Views.all.render(viewContainer, query);
        } else if (pathname.startsWith('/watch/') && Views.watch) {
            Views.watch.render(viewContainer, pathname.replace('/watch/', ''), query);
        } else if (pathname.startsWith('/channel/') && Views.channel) {
            Views.channel.render(viewContainer, pathname.replace('/channel/', ''));
        } else if (pathname.startsWith('/player/') && Views.player) {
            Views.player.render(viewContainer, pathname.replace('/player/', ''));
        } else if (pathname.startsWith('/live/') && Views.live) {
            Views.live.render(viewContainer, pathname.replace('/live/', ''));
        } else if (pathname === '/search' && Views.search) {
            Views.search.render(viewContainer, query.q || '');
        } else if (pathname === '/library' && Views.library) {
            Views.library.render(viewContainer);
        } else if (pathname === '/settings' && Views.settings) {
            Views.settings.render(viewContainer);
        } else if (pathname === '/settings/subtitles' && Views.subtitles) {
            Views.subtitles.render(viewContainer);
        } else if (pathname === '/settings/advanced' && Views.advanced) {
            Views.advanced.render(viewContainer);
        } else if (pathname.startsWith('/profile/') && Views.profile) {
            Views.profile.render(viewContainer, pathname.replace('/profile/', ''));
        } else {
            viewContainer.innerHTML = `
                <div style="padding: 60px; text-align: center;">
                    <h2>Tela em construção (${pathname})</h2>
                    <p style="color:#888; margin: 10px 0 20px;">Esta view entra nas próximas etapas.</p>
                    <button class="btn-accent" onclick="Router.navigate('/')">Voltar ao Início</button>
                </div>
            `;
        }

        loader.style.width = '100%';
        DevManager.applyForRoute(pathname);
        setTimeout(() => { loader.style.width = '0%'; }, 180);
    },

    back() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.navigate(this.historyStack[this.historyIndex], false);
        }
    },

    forward() {
        if (this.historyIndex < this.historyStack.length - 1) {
            this.historyIndex++;
            this.navigate(this.historyStack[this.historyIndex], false);
        }
    },

    // INBOX GLOBAL
    initInboxUI() {
        const popup = document.getElementById('inbox-popup');
        const toggleBtn = document.getElementById('inbox-toggle-btn');

        toggleBtn.onclick = (e) => {
            e.stopPropagation();
            popup.classList.toggle('show');
            if (popup.classList.contains('show')) this.fetchNotifications();
        };

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.inbox-wrapper')) popup.classList.remove('show');
        });

        document.querySelectorAll('.inbox-tab').forEach((btn) => {
            btn.onclick = () => {
                this.inboxTab = btn.dataset.tab;
                document.querySelectorAll('.inbox-tab').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderNotifications();
            };
        });

        document.getElementById('inbox-read-all').onclick = () => this.markRead('all');
        document.getElementById('inbox-clear-all').onclick = async () => {
            const ok = await UI.confirm({
                title: 'Limpar notificações',
                message: 'Deseja apagar todas as notificações do seu Inbox?',
                confirmText: 'Limpar'
            });
            if (!ok) return;
            await API.request('/api/notifications/clear', { method: 'POST' });
            this.notifications = [];
            this.updateInboxBadge();
            this.renderNotifications();
        };
    },

    startInboxPolling() {
        if (this.inboxInterval) clearInterval(this.inboxInterval);
        this.fetchNotifications();
        this.inboxInterval = setInterval(() => this.fetchNotifications(), 60000);
    },

    async fetchNotifications() {
        const res = await API.request('/api/notifications');
        if (res.ok && Array.isArray(res.data)) {
            this.notifications = res.data;
            this.updateInboxBadge();
            this.renderNotifications();
        }
    },

    updateInboxBadge() {
        const unread = this.notifications.filter((n) => !n.is_read).length;
        const badge = document.getElementById('inbox-badge');
        badge.innerText = unread > 99 ? '99+' : unread;
        badge.style.display = unread > 0 ? 'block' : 'none';
    },

    renderNotifications() {
        const list = document.getElementById('inbox-list');
        const filtered = this.inboxTab === 'all'
            ? this.notifications
            : this.notifications.filter((n) => n.type === this.inboxTab || (this.inboxTab === 'profile' && n.type === 'admin'));

        if (!filtered.length) {
            list.innerHTML = '<p class="muted-center">Tudo limpo por aqui.</p>';
            return;
        }

        list.innerHTML = filtered.map((n) => {
            const avatar = n.image_url || n.sender_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(n.sender_name || 'Admin')}&background=random`;
            return `
                <div class="notif-item ${!n.is_read ? 'unread' : ''}">
                    <img src="${avatar}" class="notif-avatar" loading="lazy">
                    <div class="notif-body">
                        <div class="notif-title">${n.sender_name ? `<strong>${n.sender_name}</strong> ` : ''}${n.title}</div>
                        <div class="notif-desc">${n.message}</div>
                    </div>
                    ${!n.is_read ? `<button class="notif-btn-read" onclick="Router.markRead(${n.id})"><i class="ph-bold ph-check"></i></button>` : ''}
                </div>
            `;
        }).join('');
    },

    async markRead(id) {
        await API.request('/api/notifications/read', {
            method: 'POST',
            body: id === 'all' ? {} : { id }
        });
        if (id === 'all') this.notifications.forEach((n) => { n.is_read = true; });
        else {
            const item = this.notifications.find((n) => n.id === id);
            if (item) item.is_read = true;
        }
        this.updateInboxBadge();
        this.renderNotifications();
    }
};