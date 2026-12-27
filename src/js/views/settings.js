window.Views = window.Views || {};

window.Views.settings = {
    addons: [],
    dragStartIndex: null,

    DEFAULT_ADDONS: [
        {
            name: 'Cinemeta (Catálogo)',
            url: 'https://v3-cinemeta.strem.io/manifest.json',
            description: 'Catálogo oficial do Stremio. Fornece metadados ricos para filmes e séries.',
            logo: 'https://v3-cinemeta.strem.io/logo.png',
            tags: ['Catálogos', 'Metadados'],
            active: true,
            deletable: false
        }
    ],

    normalizeAddons(list) {
        return (list || []).map((a) => ({
            ...a,
            active: a.active !== undefined ? a.active : true,
            description: a.description || 'Addon de comunidade',
            logo: a.logo || 'https://dl.strem.io/addon-logo.png',
            tags: a.tags || []
        }));
    },

    async render(container) {
        window.electronAPI?.setPage('settings');

        const cfg = await window.electronAPI.getAppConfig();
        const cacheInfo = await window.electronAPI.getCacheSize();

        container.innerHTML = `
            <div class="settings-page">
                <div class="settings-header-row">
                    <h1>Configurações</h1>
                    <p class="muted">Addons, desempenho e preferências da sua conta.</p>
                </div>

                <!-- ADDONS -->
                <section class="stg-card">
                    <div class="stg-card-head">
                        <h2><i class="fa-solid fa-puzzle-piece"></i> Gerenciar Addons</h2>
                    </div>

                    <div class="stg-addon-install">
                        <input type="text" id="addon-url-input" placeholder="https://url-do-addon/manifest.json ou stremio://..." autocomplete="off">
                        <button id="btn-install-addon"><i class="ri-download-line"></i> Instalar</button>
                    </div>

                    <ul id="installed-addons-list" class="stg-addon-list"></ul>

                    <div class="stg-addon-footer">
                        <span>Precisa de addons? <a class="stg-link" id="link-stremio-addons">Ver catálogo da comunidade <i class="ri-external-link-line"></i></a></span>
                        <button class="btn-ghost" id="btn-sync-addons"><i class="ri-cloud-fill"></i> Sincronizar na Nuvem</button>
                    </div>
                </section>

                <!-- DESEMPENHO -->
                <section class="stg-card">
                    <div class="stg-card-head">
                        <h2><i class="fa-solid fa-chart-area"></i> Desempenho</h2>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-leaf-line" style="color: #20a83e"></i> Modo Eco</strong>
                            <span>Desativa efeitos de desfoque, sombras e animações.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-eco" ${cfg.ecoMode ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-window-2-line"></i> Minimizar para a bandeja ao fechar</strong>
                            <span>Mantém o foooly Play funcionando em segundo plano.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-tray" ${cfg.hideToTray ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>

                    <div class="stg-row" id="row-ultralight">
                        <div class="stg-info">
                            <strong><i class="ri-window-fill"></i> Bandeja Ultraleve</strong>
                            <span>Destrói a janela do app ao ir para a bandeja.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-ultralight" ${cfg.ultraLightTray ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-cpu-line"></i> Aceleração de Hardware</strong>
                            <span>Desative em PCs fracos ou se houver travamentos no vídeo. Requer reiniciar.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-hw" ${cfg.hardwareAcceleration ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-shut-down-line"></i> Iniciar com o Sistema</strong>
                            <span>Abre o foooly Play automaticamente ao ligar o computador.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-autolaunch" ${cfg.autoLaunch ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>
                </section>

                <!-- DISCORD RICH PRESENCE -->
                <section class="stg-card">
                    <div class="stg-card-head">
                        <h2><i class="fa-brands fa-discord"></i> Discord Rich Presence</h2>
                    </div>
                    <div class="stg-row">
                        <div class="stg-info">
                            <strong>Ativar Rich Presence</strong>
                            <span>Exibe no seu perfil do Discord o filme, série ou anime que você está assistindo.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-rpc" ${cfg.rpcEnabled ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>
                </section>

                <!-- PERSONALIZAÇÃO & CACHE -->
                <section class="stg-card">
                    <div class="stg-card-head">
                        <h2><i class="fa-solid fa-palette"></i> Personalização e Dados</h2>
                    </div>

                    <div class="stg-row clickable" id="btn-subtitles-cfg">
                        <div class="stg-info">
                            <strong><i class="ri-closed-captioning-fill"></i> Aparência das Legendas</strong>
                            <span>Cor, tamanho, sombra, contorno e posição das legendas no player.</span>
                        </div>
                        <i class="ri-arrow-right-s-line stg-chevron"></i>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-file-2-fill"></i> Cache do Aplicativo (<span id="cache-size-label">${cacheInfo.sizeMB || '0.00'} MB</span>)</strong>
                            <span>Limpa imagens temporárias, shaders e catálogos salvos na memória.</span>
                        </div>
                        <button class="btn-ghost" id="btn-clear-cache"><i class="ri-delete-bin-6-line"></i> Limpar Cache</button>
                    </div>

                    <div class="stg-row clickable" id="btn-donate">
                        <div class="stg-info">
                            <strong><i class="ri-hand-heart-fill"></i> Apoiar o foooly Play</strong>
                            <span>Ajude a manter os servidores e o desenvolvimento ativo.</span>
                        </div>
                        <i class="ri-external-link-line stg-chevron"></i>
                    </div>
                </section>

                <!-- MODO DESENVOLVEDOR -->
                <section class="stg-card">
                    <div class="stg-card-head">
                        <h2><i class="ri-code-s-slash-line"></i> Desenvolvedor</h2>
                    </div>

                    <div class="stg-row">
                        <div class="stg-info">
                            <strong><i class="ri-terminal-box-line"></i> Modo Desenvolvedor</strong>
                            <span>Configurações avançadas e customização.</span>
                        </div>
                        <label class="stg-switch">
                            <input type="checkbox" id="cfg-devmode" ${cfg.devMode ? 'checked' : ''}>
                            <span class="stg-slider"></span>
                        </label>
                    </div>

                    <div class="stg-row clickable ${cfg.devMode ? '' : 'hidden'}" id="btn-advanced-cfg">
                        <div class="stg-info">
                            <strong><i class="ri-tools-fill"></i> Configurações avançadas</strong>
                        </div>
                        <i class="ri-arrow-right-s-line stg-chevron"></i>
                    </div>
                </section>

                <!-- ZONA DE PERIGO -->
                <section class="stg-card danger-card">
                    <div class="stg-card-head">
                        <h2><i class="fa-solid fa-triangle-exclamation"></i> Zona de perigo</h2>
                    </div>
                    <div class="stg-row clickable" id="btn-logout">
                        <div class="stg-info">
                            <strong style="color:#ff6b6b">Sair da Conta</strong>
                            <span>Encerra sua sessão atual neste computador.</span>
                        </div>
                        <i class="ri-logout-box-line" style="color:#ff6b6b; font-size:1.2rem;"></i>
                    </div>
                    <div class="stg-row clickable" id="btn-delete-account">
                        <div class="stg-info">
                            <strong style="color:#ff4d4d">Excluir Minha Conta</strong>
                            <span>Exclui permanentemente sua conta, lista, avaliações e histórico.</span>
                        </div>
                        <i class="ri-delete-bin-fill" style="color:#ff4d4d; font-size:1.2rem;"></i>
                    </div>
                </section>
            </div>
        `;

        this.bindEvents();
        await this.loadAddons();
    },

    bindEvents() {
        const askRelaunch = async (msg) => {
            const ok = await UI.confirm({
                title: 'Reiniciar Aplicativo',
                message: msg,
                confirmText: 'Reiniciar agora'
            });
            if (ok) window.electronAPI.relaunchApp();
        };

        // Modo Eco
        document.getElementById('cfg-eco').onchange = async (e) => {
            const enabled = e.target.checked;
            document.body.classList.toggle('eco-mode', enabled);
            await window.electronAPI.updateAppConfig({ ecoMode: enabled });
            UI.toast(enabled ? 'Modo Eco ativado!' : 'Modo Eco desativado.', 'success');
        };

        // Bandeja
        document.getElementById('cfg-tray').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ hideToTray: enabled });
            UI.toast(enabled ? 'Fechar agora minimiza para a bandeja.' : 'Fechar agora encerra o app.', 'info');
        };

        // Bandeja Ultraleve
        document.getElementById('cfg-ultralight').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ ultraLightTray: enabled });
            UI.toast(enabled ? 'Bandeja Ultraleve ativada!' : 'Bandeja Ultraleve desativada.', 'info');
        };

        // Aceleração de Hardware
        document.getElementById('cfg-hw').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ hardwareAcceleration: enabled });
            askRelaunch('A alteração na Aceleração de Hardware só entra em vigor após reiniciar o Foooly Play. Deseja reiniciar agora?');
        };

        // Auto Launch
        document.getElementById('cfg-autolaunch').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ autoLaunch: enabled });
            UI.toast(enabled ? 'Inicialização automática ativada.' : 'Inicialização automática desativada.', 'info');
        };

        // Discord RPC
        document.getElementById('cfg-rpc').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ rpcEnabled: enabled });
            UI.toast(enabled ? 'Discord Rich Presence ativado.' : 'Discord Rich Presence desativado.', 'info');
        };

        // Links & Ações
        document.getElementById('link-stremio-addons').onclick = () => window.electronAPI.openExternal('https://stremio-addons.net/');
        document.getElementById('btn-donate').onclick = () => window.electronAPI.openExternal('https://foooly.com/doar');
        document.getElementById('btn-subtitles-cfg').onclick = () => Router.navigate('/settings/subtitles');

        // Limpar Cache
        document.getElementById('btn-clear-cache').onclick = async () => {
            const res = await window.electronAPI.clearAppCache();
            API.cache.clear();
            sessionStorage.clear();
            if (res.success) {
                document.getElementById('cache-size-label').innerText = '0.00 MB';
                UI.toast('Cache limpo com sucesso!', 'success');
            } else {
                UI.toast('Erro ao limpar cache.', 'error');
            }
        };

        // Instalar Addon
        document.getElementById('btn-install-addon').onclick = () => this.installAddon();
        document.getElementById('addon-url-input').onkeydown = (e) => {
            if (e.key === 'Enter') this.installAddon();
        };

        // Sincronizar Addons na nuvem
        document.getElementById('btn-sync-addons').onclick = async () => {
            const res = await API.request('/api/addons', {
                method: 'POST',
                body: { addons: this.addons }
            });
            if (res.ok) UI.toast('Addons sincronizados com sua conta!', 'success');
            else UI.toast('Falha ao sincronizar addons.', 'error');
        };

        // Modo Desenvolvedor
        document.getElementById('cfg-devmode').onchange = async (e) => {
            const enabled = e.target.checked;
            await window.electronAPI.updateAppConfig({ devMode: enabled });
            DevManager.setDevMode(enabled);
            document.getElementById('btn-advanced-cfg').classList.toggle('hidden', !enabled);
            UI.toast(
                enabled ? 'Modo Desenvolvedor ativado' : 'Modo Desenvolvedor desativado',
                enabled ? 'success' : 'info'
            );
        };
        document.getElementById('btn-advanced-cfg').onclick = () => Router.navigate('/settings/advanced');

        // Logout
        document.getElementById('btn-logout').onclick = async () => {
            const ok = await UI.confirm({
                title: 'Sair da Conta',
                message: 'Deseja encerrar sua sessão no Foooly Play Desktop?',
                confirmText: 'Sair'
            });
            if (ok) API.logout();
        };

        // Deletar Conta
        document.getElementById('btn-delete-account').onclick = async () => {
            const ok = await UI.confirm({
                title: 'Excluir Conta Permanentemente',
                message: 'Esta ação não pode ser desfeita. Todo seu histórico, lista e avaliações serão perdidos.',
                confirmText: 'Excluir Conta'
            });
            if (!ok) return;
            const res = await API.request('/api/account/delete', { method: 'POST' });
            if (res.ok && res.data?.success) {
                UI.toast('Conta deletada.', 'success');
                API.logout();
            } else {
                UI.toast('Erro ao excluir conta.', 'error');
            }
        };
    },

    async loadAddons() {
        this.addons = this.normalizeAddons(
            JSON.parse(localStorage.getItem('stremio_addons_v2')) || this.DEFAULT_ADDONS
        );
        this.renderAddons();

        const res = await API.request('/api/addons');
        if (res.ok && res.data?.addons && res.data.addons.length > 0) {
            this.addons = this.normalizeAddons(res.data.addons);
            localStorage.setItem('stremio_addons_v2', JSON.stringify(this.addons));
            this.renderAddons();
        }
    },

    async saveAddons() {
        localStorage.setItem('stremio_addons_v2', JSON.stringify(this.addons));
        this.renderAddons();
        await API.request('/api/addons', { method: 'POST', body: { addons: this.addons } });
    },

    async installAddon() {
        const input = document.getElementById('addon-url-input');
        let url = input.value.trim();
        if (!url) return;

        if (url.startsWith('stremio://')) url = url.replace('stremio://', 'https://');
        if (!url.endsWith('manifest.json')) url = url.endsWith('/') ? `${url}manifest.json` : `${url}/manifest.json`;

        if (this.addons.some((a) => a.url === url)) {
            UI.toast('Este addon já está instalado!', 'warning');
            return;
        }

        const btn = document.getElementById('btn-install-addon');
        btn.disabled = true;
        btn.innerHTML = '<i class="ph-light ph-circle-notch loadspin"></i> Instalando...';

        try {
            // No Desktop, busca direto pelo net.fetch do Electron (sem depender de CORS ou sobrecarregar o proxy)
            const manifest = await API.fetchExternal(url);
            if (!manifest || !manifest.name) throw new Error('Manifest inválido');

            const tags = [];
            if (manifest.catalogs?.length) tags.push('Catálogos');
            if (manifest.resources) {
                const resTypes = Array.isArray(manifest.resources) ? manifest.resources.map((r) => r.name || r) : [];
                if (resTypes.includes('stream')) tags.push('Streams');
                if (resTypes.includes('meta')) tags.push('Metadados');
                if (resTypes.includes('subtitles')) tags.push('Legendas');
            }

            this.addons.push({
                name: manifest.name,
                url,
                description: manifest.description || 'Addon instalado pelo usuário.',
                logo: manifest.logo || manifest.icon || 'https://dl.strem.io/addon-logo.png',
                tags,
                active: true,
                deletable: true
            });

            await this.saveAddons();
            input.value = '';
            UI.toast(`Addon "${manifest.name}" instalado!`, 'success');
        } catch (err) {
            UI.toast('Não foi possível instalar o addon. Verifique a URL.', 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="ri-download-line"></i> Instalar';
        }
    },

    renderAddons() {
        const list = document.getElementById('installed-addons-list');
        if (!list) return;
        list.innerHTML = '';

        this.addons.forEach((addon, index) => {
            const li = document.createElement('li');
            li.className = 'stg-addon-item';
            li.draggable = true;
            li.dataset.index = index;

            const tagsHtml = (addon.tags || []).map((t) => `<span class="stg-tag">${t}</span>`).join('');
            const deleteBtn = addon.deletable !== false
                ? `<button class="stg-icon-btn danger" data-act="delete" data-tooltip="Remover"><i class="ri-delete-bin-fill"></i></button>`
                : '';

            li.innerHTML = `
                <i class="ri-draggable stg-drag-handle"></i>
                <img src="${addon.logo}" class="stg-addon-logo" onerror="this.src='https://dl.strem.io/addon-logo.png'">
                <div class="stg-addon-meta">
                    <strong>${addon.name}</strong>
                    <p>${addon.description}</p>
                    <div class="stg-tags">${tagsHtml}</div>
                </div>
                <div class="stg-addon-actions">
                    <button class="stg-icon-btn" data-act="config" data-tooltip="Configurar"><i class="ri-settings-3-fill"></i></button>
                    <button class="stg-icon-btn" data-act="edit" data-tooltip="Editar URL"><i class="ri-pencil-fill"></i></button>
                    ${deleteBtn}
                </div>
            `;

            // Ações
            li.querySelector('[data-act="config"]').onclick = () => {
                if (addon.url.includes('/manifest.json')) {
                    window.electronAPI.openExternal(addon.url.replace('/manifest.json', '/configure'));
                } else {
                    UI.toast('Este addon não possui página de configuração.', 'info');
                }
            };

            li.querySelector('[data-act="edit"]').onclick = async () => {
                const novaUrl = await UI.prompt({
                    title: 'Editar URL do Addon',
                    message: `Altere a URL de "${addon.name}" com cuidado:`,
                    defaultValue: addon.url
                });
                if (novaUrl && novaUrl !== addon.url) {
                    this.addons[index].url = novaUrl;
                    await this.saveAddons();
                    UI.toast('URL atualizada!', 'success');
                }
            };

            const delEl = li.querySelector('[data-act="delete"]');
            if (delEl) {
                delEl.onclick = async () => {
                    const ok = await UI.confirm({
                        title: 'Remover Addon',
                        message: `Deseja remover "${addon.name}"?`,
                        confirmText: 'Remover'
                    });
                    if (ok) {
                        this.addons.splice(index, 1);
                        await this.saveAddons();
                        UI.toast('Addon removido.', 'success');
                    }
                };
            }

            // Drag & Drop
            li.ondragstart = () => { this.dragStartIndex = index; li.classList.add('dragging'); };
            li.ondragover = (e) => e.preventDefault();
            li.ondragenter = () => li.classList.add('drag-over');
            li.ondragleave = () => li.classList.remove('drag-over');
            li.ondrop = async (e) => {
                e.stopPropagation();
                li.classList.remove('drag-over');
                if (this.dragStartIndex !== null && this.dragStartIndex !== index) {
                    const [moved] = this.addons.splice(this.dragStartIndex, 1);
                    this.addons.splice(index, 0, moved);
                    await this.saveAddons();
                }
            };
            li.ondragend = () => {
                li.classList.remove('dragging');
                list.querySelectorAll('.stg-addon-item').forEach((el) => el.classList.remove('drag-over'));
            };

            list.appendChild(li);
        });
    }
};