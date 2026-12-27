window.Views = window.Views || {};

window.Views.advanced = {
    editingType: null,
    editingId: null,
    dragStartIndex: null,

    escapeHtml(str = '') {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    getScopeLabel(scope) {
        const found = DevManager.PAGES.find((p) => p.value === scope);
        return found ? found.label : scope;
    },

    render(container) {
        if (!DevManager.enabled) {
            UI.toast('Ative o Modo Desenvolvedor para acessar esta página.', 'warning');
            return Router.navigate('/settings');
        }

        const scopeOptions = DevManager.PAGES
            .map((p) => `<option value="${p.value}">${p.label}</option>`)
            .join('');

        container.innerHTML = `
            <div class="settings-page">
                <div class="settings-header-row" style="display:flex; align-items:center; gap:14px;">
                    <button class="stg-icon-btn" id="adv-back-btn" data-tooltip="Voltar" data-position="right"><i class="ri-arrow-left-line"></i></button>
                    <div>
                        <h1 style="margin:0;">Configurações Avançadas</h1>
                    </div>
                </div>

                <!-- CSS CUSTOMIZADO -->
                <section class="stg-card">
                    <div class="stg-card-head adv-card-head">
                        <div>
                            <h2><i class="ri-css3-fill" style="color:#4da3ff"></i> CSS</h2>
                        </div>
                        <div class="adv-head-actions">
                            <button class="btn-ghost" id="btn-import-css"><i class="ri-upload-2-line"></i> Importar</button>
                            <button class="btn-ghost" id="btn-export-css"><i class="ri-download-2-line"></i> Exportar</button>
                            <button class="btn-accent" id="btn-add-css"><i class="ri-add-line"></i> Adicionar CSS</button>
                        </div>
                    </div>

                    <ul id="dev-css-list" class="stg-addon-list" style="padding: 14px 20px;"></ul>
                </section>

                <!-- JAVASCRIPT PERSONALIZADO -->
                <section class="stg-card">
                    <div class="stg-card-head adv-card-head">
                        <div>
                            <h2><i class="ri-javascript-fill" style="color:#f7df1e"></i> JavaScript</h2>
                        </div>
                        <div class="adv-head-actions">
                            <button class="btn-ghost" id="btn-import-js"><i class="ri-upload-2-line"></i> Importar</button>
                            <button class="btn-ghost" id="btn-export-js"><i class="ri-download-2-line"></i> Exportar</button>
                            <button class="btn-accent" id="btn-add-js"><i class="ri-add-line"></i> Adicionar Script</button>
                        </div>
                    </div>

                    <div class="dev-warning-box">
                        <i class="ri-error-warning-fill"></i>
                        <div>
                            <strong>Atenção:</strong>
                            Colar scripts de terceiros é de total responsabilidade do usuário. Códigos maliciosos podem ler dados locais ou comprometer o acesso à sua conta. Só execute scripts em que você confia.
                        </div>
                    </div>

                    <ul id="dev-js-list" class="stg-addon-list" style="padding: 14px 20px;"></ul>
                </section>

                <p style="margin-top: 15px; color: gray; font-size: 14px;"> 
                    Talvez para aplicar o script corretamente poderá ser necessário recarregar o 
                    aplicativo.<br> Pressione <kbd>Ctrl + R</kbd> para 
                    recarregar ou <kbd onclick="location.reload()">Clique aqui</kbd>.
                </p>

                <!-- Input oculto para importar arquivos JSON -->
                <input type="file" id="dev-import-file" accept=".json,application/json" class="hidden">

                <!-- Modal de Criação / Edição de CSS ou JS -->
                <div class="app-modal-overlay hidden" id="dev-code-modal">
                    <div class="app-modal-box dev-modal-box">
                        <h3 id="dev-modal-title">Adicionar CSS</h3>

                        <div class="prof-edit-form" style="margin-top: 12px;">
                            <label>Nome
                                <input type="text" id="dev-field-name" placeholder="Ex: Tema OLED, Atalho customizado..." autocomplete="off">
                            </label>

                            <label>Onde aplicar
                                <select id="dev-field-scope" class="det-select">${scopeOptions}</select>
                            </label>

                            <label>Código
                                <textarea id="dev-field-code" class="dev-code-textarea" rows="11" spellcheck="false" placeholder="Cole ou digite seu código aqui..."></textarea>
                            </label>
                        </div>

                        <div class="app-modal-actions" style="margin-top: 18px;">
                            <button class="btn-ghost" id="dev-modal-cancel">Cancelar</button>
                            <button class="btn-accent" id="dev-modal-save">Salvar</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
        this.renderCssList();
        this.renderJsList();
    },

    bindEvents() {
        document.getElementById('adv-back-btn').onclick = () => Router.navigate('/settings');

        document.getElementById('btn-add-css').onclick = () => this.openModal('css');
        document.getElementById('btn-add-js').onclick = () => this.openModal('js');

        document.getElementById('btn-export-css').onclick = () => this.exportData('css');
        document.getElementById('btn-export-js').onclick = () => this.exportData('js');

        document.getElementById('btn-import-css').onclick = () => this.triggerImport('css');
        document.getElementById('btn-import-js').onclick = () => this.triggerImport('js');

        document.getElementById('dev-modal-cancel').onclick = () => this.closeModal();
        document.getElementById('dev-modal-save').onclick = () => this.saveModal();

        const codeArea = document.getElementById('dev-field-code');
        codeArea.onkeydown = (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = codeArea.selectionStart;
                const end = codeArea.selectionEnd;
                codeArea.value = codeArea.value.substring(0, start) + '  ' + codeArea.value.substring(end);
                codeArea.selectionStart = codeArea.selectionEnd = start + 2;
            }
        };
    },

    openModal(type, item = null) {
        this.editingType = type;
        this.editingId = item ? item.id : null;

        document.getElementById('dev-modal-title').innerText = item
            ? `Editar ${type === 'css' ? 'CSS' : 'JavaScript'}`
            : `Adicionar ${type === 'css' ? 'CSS Customizado' : 'JavaScript Personalizado'}`;

        document.getElementById('dev-field-name').value = item ? item.name : '';
        document.getElementById('dev-field-scope').value = item ? item.scope : 'all';
        document.getElementById('dev-field-code').value = item ? item.code : '';
        document.getElementById('dev-field-code').placeholder = type === 'css'
            ? '/* Exemplo */\nbody { --accent: #00d4ff; }'
            : '// Exemplo\nconsole.log("Script customizado rodando!");';

        document.getElementById('dev-code-modal').classList.remove('hidden');
        document.getElementById('dev-field-name').focus();
    },

    closeModal() {
        document.getElementById('dev-code-modal').classList.add('hidden');
        this.editingType = null;
        this.editingId = null;
    },

    saveModal() {
        const name = document.getElementById('dev-field-name').value.trim();
        const scope = document.getElementById('dev-field-scope').value;
        const code = document.getElementById('dev-field-code').value;

        if (!name) return UI.toast('Informe um nome para identificar o item.', 'warning');
        if (!code.trim()) return UI.toast('O campo de código não pode ficar vazio.', 'warning');

        const isCss = this.editingType === 'css';
        const list = isCss ? DevManager.getCssList() : DevManager.getJsList();

        if (this.editingId) {
            const idx = list.findIndex((i) => i.id === this.editingId);
            if (idx !== -1) {
                list[idx] = { ...list[idx], name, scope, code };
                if (!isCss) DevManager.executedGlobalJs.delete(this.editingId);
            }
        } else {
            list.push({
                id: `${this.editingType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                name,
                scope,
                code,
                active: true
            });
        }

        if (isCss) {
            DevManager.saveCssList(list);
            this.renderCssList();
            UI.toast('CSS salvo e aplicado!', 'success');
        } else {
            DevManager.saveJsList(list);
            this.renderJsList();
            UI.toast('Script salvo! Será executado na página selecionada.', 'success');
        }

        this.closeModal();
    },

    renderCssList() {
        const ul = document.getElementById('dev-css-list');
        if (!ul) return;

        const list = DevManager.getCssList();
        if (!list.length) {
            ul.innerHTML = '<p class="muted-center" style="padding:14px;">Nenhum CSS customizado criado ainda.</p>';
            return;
        }

        ul.innerHTML = '';
        list.forEach((item) => {
            const li = document.createElement('li');
            li.className = `stg-addon-item ${item.active === false ? 'dev-item-off' : ''}`;
            li.style.cursor = 'default';

            li.innerHTML = `
                <div class="stg-addon-meta">
                    <strong>${this.escapeHtml(item.name)}</strong>
                    <div class="stg-tags" style="margin-top:6px;">
                        <span class="stg-tag">${this.escapeHtml(this.getScopeLabel(item.scope))}</span>
                    </div>
                </div>
                <div class="stg-addon-actions">
                    <label class="stg-switch">
                        <input type="checkbox" data-act="toggle" ${item.active !== false ? 'checked' : ''}>
                        <span class="stg-slider"></span>
                    </label>
                    <button class="stg-icon-btn" data-act="edit" data-tooltip="Editar"><i class="ri-pencil-fill"></i></button>
                    <button class="stg-icon-btn danger" data-act="delete" data-tooltip="Apagar"><i class="ri-delete-bin-fill"></i></button>
                </div>
            `;

            li.querySelector('[data-act="toggle"]').onchange = (e) => {
                const updated = DevManager.getCssList().map((c) =>
                    c.id === item.id ? { ...c, active: e.target.checked } : c
                );
                DevManager.saveCssList(updated);
                this.renderCssList();
            };

            li.querySelector('[data-act="edit"]').onclick = () => this.openModal('css', item);

            li.querySelector('[data-act="delete"]').onclick = async () => {
                const ok = await UI.confirm({
                    title: 'Apagar CSS',
                    message: `Deseja apagar "${item.name}"?`,
                    confirmText: 'Apagar'
                });
                if (!ok) return;
                DevManager.saveCssList(DevManager.getCssList().filter((c) => c.id !== item.id));
                this.renderCssList();
                UI.toast('CSS removido.', 'info');
            };

            ul.appendChild(li);
        });
    },

    renderJsList() {
        const ul = document.getElementById('dev-js-list');
        if (!ul) return;

        const list = DevManager.getJsList();
        if (!list.length) {
            ul.innerHTML = '<p class="muted-center" style="padding:14px;">Nenhum script personalizado criado ainda.</p>';
            return;
        }

        ul.innerHTML = '';
        list.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = `stg-addon-item ${item.active === false ? 'dev-item-off' : ''}`;
            li.draggable = true;
            li.dataset.index = index;

            li.innerHTML = `
                <i class="ri-draggable stg-drag-handle"></i>
                <div class="stg-addon-meta">
                    <strong>${this.escapeHtml(item.name)}</strong>
                    <div class="stg-tags" style="margin-top:6px;">
                        <span class="stg-tag">#${index + 1}</span>
                        <span class="stg-tag">${this.escapeHtml(this.getScopeLabel(item.scope))}</span>
                    </div>
                </div>
                <div class="stg-addon-actions">
                    <label class="stg-switch">
                        <input type="checkbox" data-act="toggle" ${item.active !== false ? 'checked' : ''}>
                        <span class="stg-slider"></span>
                    </label>
                    <button class="stg-icon-btn" data-act="edit" data-tooltip="Editar"><i class="ri-pencil-fill"></i></button>
                    <button class="stg-icon-btn danger" data-act="delete" data-tooltip="Apagar"><i class="ri-delete-bin-fill"></i></button>
                </div>
            `;

            li.querySelector('[data-act="toggle"]').onchange = (e) => {
                const updated = DevManager.getJsList().map((s) =>
                    s.id === item.id ? { ...s, active: e.target.checked } : s
                );
                if (!e.target.checked) DevManager.executedGlobalJs.delete(item.id);
                DevManager.saveJsList(updated);
                this.renderJsList();
            };

            li.querySelector('[data-act="edit"]').onclick = () => this.openModal('js', item);

            li.querySelector('[data-act="delete"]').onclick = async () => {
                const ok = await UI.confirm({
                    title: 'Apagar Script',
                    message: `Deseja apagar "${item.name}"?`,
                    confirmText: 'Apagar'
                });
                if (!ok) return;
                DevManager.executedGlobalJs.delete(item.id);
                DevManager.saveJsList(DevManager.getJsList().filter((s) => s.id !== item.id));
                this.renderJsList();
                UI.toast('Script removido.', 'info');
            };

            li.ondragstart = () => { this.dragStartIndex = index; li.classList.add('dragging'); };
            li.ondragover = (e) => e.preventDefault();
            li.ondragenter = () => li.classList.add('drag-over');
            li.ondragleave = () => li.classList.remove('drag-over');
            li.ondrop = (e) => {
                e.stopPropagation();
                li.classList.remove('drag-over');
                if (this.dragStartIndex !== null && this.dragStartIndex !== index) {
                    const current = DevManager.getJsList();
                    const [moved] = current.splice(this.dragStartIndex, 1);
                    current.splice(index, 0, moved);
                    DevManager.saveJsList(current);
                    this.renderJsList();
                }
            };
            li.ondragend = () => {
                li.classList.remove('dragging');
                ul.querySelectorAll('.stg-addon-item').forEach((el) => el.classList.remove('drag-over'));
            };

            ul.appendChild(li);
        });
    },

    exportData(type) {
        const list = type === 'css' ? DevManager.getCssList() : DevManager.getJsList();
        if (!list.length) return UI.toast(`Nenhum ${type.toUpperCase()} para exportar.`, 'info');

        const payload = {
            app: 'fooolyPlay',
            type,
            exportedAt: new Date().toISOString(),
            items: list
        };

        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fooolyplay-${type}-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        UI.toast(`${type.toUpperCase()} exportado com sucesso!`, 'success');
    },

    triggerImport(type) {
        const input = document.getElementById('dev-import-file');
        input.value = '';
        input.onchange = async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            try {
                const raw = await file.text();
                const parsed = JSON.parse(raw);
                const incoming = Array.isArray(parsed) ? parsed : parsed.items;

                if (!Array.isArray(incoming)) throw new Error('Formato inválido');

                const validItems = incoming
                    .filter((i) => i && typeof i.name === 'string' && typeof i.code === 'string')
                    .map((i) => ({
                        id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                        name: i.name.trim(),
                        scope: i.scope || 'all',
                        code: i.code,
                        active: i.active !== false
                    }));

                if (!validItems.length) throw new Error('Nenhum item válido encontrado');

                if (type === 'css') {
                    DevManager.saveCssList([...DevManager.getCssList(), ...validItems]);
                    this.renderCssList();
                } else {
                    DevManager.saveJsList([...DevManager.getJsList(), ...validItems]);
                    this.renderJsList();
                }

                UI.toast(`${validItems.length} item(ns) importado(s)!`, 'success');
            } catch {
                UI.toast('Arquivo inválido. Selecione um JSON exportado pelo Foooly Play.', 'error');
            }
        };
        input.click();
    }
};