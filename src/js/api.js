window.UI = {
    toast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const icons = {
            success: 'ri-checkbox-circle-fill',
            error: 'ri-close-circle-fill',
            warning: 'ri-alert-fill',
            info: 'ri-information-line'
        };

        const el = document.createElement('div');
        el.className = `toast-msg toast-${type}`;
        el.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
        container.appendChild(el);

        setTimeout(() => el.classList.add('show'), 10);
        setTimeout(() => {
            el.classList.remove('show');
            setTimeout(() => el.remove(), 250);
        }, duration);
    },

    confirm({ title = 'Confirmar', message = '', confirmText = 'Confirmar' }) {
        return new Promise((resolve) => {
            const modal = document.getElementById('app-modal');
            const input = document.getElementById('app-modal-input');
            const btnOk = document.getElementById('app-modal-confirm');
            const btnCancel = document.getElementById('app-modal-cancel');

            document.getElementById('app-modal-title').innerText = title;
            document.getElementById('app-modal-desc').innerText = message;
            input.classList.add('hidden');
            btnOk.innerText = confirmText;
            modal.classList.remove('hidden');

            const close = (result) => {
                modal.classList.add('hidden');
                btnOk.onclick = null;
                btnCancel.onclick = null;
                resolve(result);
            };

            btnOk.onclick = () => close(true);
            btnCancel.onclick = () => close(false);
        });
    },

    prompt({ title = 'Editar', message = '', defaultValue = '', confirmText = 'Salvar' }) {
        return new Promise((resolve) => {
            const modal = document.getElementById('app-modal');
            const input = document.getElementById('app-modal-input');
            const btnOk = document.getElementById('app-modal-confirm');
            const btnCancel = document.getElementById('app-modal-cancel');

            document.getElementById('app-modal-title').innerText = title;
            document.getElementById('app-modal-desc').innerText = message;
            input.value = defaultValue;
            input.classList.remove('hidden');
            btnOk.innerText = confirmText;
            modal.classList.remove('hidden');
            input.focus();

            const close = (val) => {
                modal.classList.add('hidden');
                btnOk.onclick = null;
                btnCancel.onclick = null;
                resolve(val);
            };

            btnOk.onclick = () => close(input.value.trim());
            btnCancel.onclick = () => close(null);
        });
    }
};

window.API = {
    user: null,
    cache: new Map(),

    async request(endpoint, { method = 'GET', body = null } = {}) {
        const res = await window.electronAPI.apiRequest({ endpoint, method, body });
        if (res.status === 401 && endpoint !== '/api/me') {
            this.user = null;
            Router.updateShellUser();
            Router.navigate('/login');
        }
        return res;
    },

    async fetchExternal(rawUrl) {
        if (this.cache.has(rawUrl)) return this.cache.get(rawUrl);
        const res = await window.electronAPI.apiRequest({ rawUrl, method: 'GET' });
        if (res.ok && res.data) {
            if (this.cache.size > 120) {
                this.cache.delete(this.cache.keys().next().value);
            }
            this.cache.set(rawUrl, res.data);
            return res.data;
        }
        return null;
    },

    async checkSession() {
        const res = await this.request('/api/me');
        if (res.ok && res.data?.loggedIn) {
            this.user = res.data.user;
            return this.user;
        }
        this.user = null;
        return null;
    },

    async login(email, password) {
        const res = await this.request('/auth/login', {
            method: 'POST',
            body: { email, password }
        });

        const wentHome = res.redirected && res.finalUrl && !res.finalUrl.includes('/login');
        if (wentHome || res.ok) {
            const user = await this.checkSession();
            if (user) return { ok: true };
        }
        return { ok: false, error: 'Email ou senha inválidos.' };
    },

    async register(username, email, password) {
        const res = await this.request('/auth/register', {
            method: 'POST',
            body: { username, email, password }
        });

        if (res.redirected && res.finalUrl?.includes('/login')) {
            return { ok: true };
        }
        if (res.status === 429) {
            return { ok: false, error: 'Limite de criação de conta atingido. Aguarde 24 horas.' };
        }
        return { ok: false, error: 'Verifique os dados informados (email ou usuário podem já existir).' };
    },

    async logout() {
        await this.request('/logout');
        this.user = null;
        this.cache.clear();
        sessionStorage.clear();
        Router.updateShellUser();
        Router.navigate('/login');
    }
};