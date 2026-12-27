window.Views = window.Views || {};

window.Views.details = {
    baseId: '',
    meta: null,
    isSeries: false,
    isAnime: false,
    inLibrary: false,
    currentRating: 0,

    escapeHtml(str = '') {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    renderStars(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            if (rating >= i) html += '<i class="ri-star-fill"></i>';
            else if (rating >= i - 0.5) html += '<i class="ri-star-half-fill"></i>';
            else html += '<i class="ri-star-line"></i>';
        }
        return html;
    },

    async render(container, fullId) {
        const decodedId = decodeURIComponent(fullId);
        if (decodedId.startsWith('kitsu:')) {
            this.baseId = decodedId.split(':').slice(0, 2).join(':');
        } else if (decodedId.includes(':')) {
            this.baseId = decodedId.split(':')[0];
        } else {
            this.baseId = decodedId;
        }

        this.meta = null;
        this.isSeries = false;
        this.isAnime = this.baseId.startsWith('kitsu:');
        this.inLibrary = false;
        this.currentRating = 0;

        container.innerHTML = `
            <div class="details-page">
                <div class="det-hero" id="det-hero-bg">
                    <div class="det-hero-fade"></div>
                    <div class="det-hero-content">
                        <h1 id="det-title"><i class="ph-light ph-circle-notch loadspin"></i></h1>
                        <img id="det-logo" class="det-logo hidden" src="" alt="Logo">
                        <div class="det-meta-row">
                            <span id="det-year"></span>
                            <span id="det-duration"></span>
                            <span class="det-badge">HD</span>
                            <span id="det-avg-rating" class="det-avg hidden"></span>
                        </div>
                        <div class="det-genres" id="det-genres"></div>
                        <p class="det-desc" id="det-desc"></p>
                        <div class="det-actions">
                            <button class="btn-pill-play" id="det-play-btn">
                                <i class="ph-fill ph-play"></i> <span id="det-play-text">Assistir</span>
                            </button>
                            <button class="det-circle-btn" id="det-lib-btn" data-tooltip="Minha Lista">
                                <i class="ri-add-line"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Temporadas e Episódios -->
                <section class="det-section hidden" id="det-seasons-section">
                    <div class="det-season-tabs hidden" id="det-season-tabs"></div>
                    <div class="slider-wrapper">
                        <button class="slider-arrow left" id="ep-left"><i class="ri-arrow-left-s-line"></i></button>
                        <div class="det-ep-grid" id="det-ep-grid"></div>
                        <button class="slider-arrow right visible" id="ep-right"><i class="ri-arrow-right-s-line"></i></button>
                    </div>
                </section>

                <!-- Ficha Técnica -->
                <section class="det-section">
                    <h2>Detalhes</h2>
                    <div class="det-info-grid">
                        <div class="det-info-item"><span>Status</span><strong id="d-status">-</strong></div>
                        <div class="det-info-item"><span>Lançamento</span><strong id="d-year">-</strong></div>
                        <div class="det-info-item"><span>Duração</span><strong id="d-runtime">-</strong></div>
                        <div class="det-info-item"><span>País</span><strong id="d-country">-</strong></div>
                    </div>
                </section>

                <!-- Elenco -->
                <section class="det-section">
                    <h2>Elenco</h2>
                    <div class="det-cast-list" id="det-cast-list">
                        <span class="muted">Elenco não disponível.</span>
                    </div>
                </section>

                <!-- Avaliações & Comentários -->
                <section class="det-section det-social">
                    <div class="det-tabs">
                        <button class="det-tab active" id="tab-reviews"><i class="ri-star-smile-fill"></i> Avaliações (<span id="count-reviews">0</span>)</button>
                        <button class="det-tab" id="tab-comments"><i class="ri-discuss-fill"></i> Comentários (<span id="count-comments">0</span>)</button>
                    </div>

                    <div id="panel-reviews">
                        <div class="det-rev-toolbar">
                            <button class="btn-accent" id="btn-open-review"><i class="ri-edit-line"></i> Escrever Avaliação</button>
                            <select id="review-sort" class="det-select">
                                <option value="recent">Mais Recentes</option>
                                <option value="highest">Melhores Notas</option>
                            </select>
                        </div>
                        <div id="reviews-list"><p class="muted-center">Carregando avaliações...</p></div>
                    </div>

                    <div id="panel-comments" class="hidden">
                        <div class="det-comment-form">
                            <input type="text" id="new-comment-input" placeholder="Adicionar um comentário..." autocomplete="off">
                            <button class="btn-accent" id="btn-post-comment">Comentar</button>
                        </div>
                        <div class="checkbox-wrapper-46" style="margin-top: -10px; margin-bottom: 32px;">
                            <input type="checkbox" id="new-comment-spoiler" class="inp-cbx" />
                            <label for="new-comment-spoiler" class="cbx">
                                <span>
                                    <svg viewBox="0 0 12 10" height="10px" width="12px">
                                        <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
                                    </svg>
                                </span>
                                <span>Spoiler</span>
                            </label>
                        </div>
                        <div id="comments-list"><p class="muted-center">Carregando comentários...</p></div>
                    </div>
                </section>

                <!-- Modal de Avaliação -->
                <div class="app-modal-overlay hidden" id="review-modal">
                    <div class="app-modal-box" style="max-width: 440px;">
                        <h3>Avaliar Conteúdo</h3>
                        <div class="det-star-picker" id="star-picker">
                            <i class="ri-star-line" data-val="1"></i>
                            <i class="ri-star-line" data-val="2"></i>
                            <i class="ri-star-line" data-val="3"></i>
                            <i class="ri-star-line" data-val="4"></i>
                            <i class="ri-star-line" data-val="5"></i>
                            <span id="rating-display">0.0/5</span>
                        </div>
                        <textarea id="rev-text" rows="4" class="det-textarea" placeholder="Escreva sua opinião..."></textarea>
                        <div class="det-check-row">
                            <div class="checkbox-wrapper-46">
                                <input type="checkbox" id="rev-watched" class="inp-cbx" checked/>
                                <label for="rev-watched" class="cbx">
                                    <span>
                                        <svg viewBox="0 0 12 10" height="10px" width="12px">
                                            <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
                                        </svg>
                                    </span>
                                    <span>Já assisti</span>
                                </label>
                            </div>
                            <div class="checkbox-wrapper-46">
                                <input type="checkbox" id="rev-rewatched" class="inp-cbx" />
                                <label for="rev-rewatched" class="cbx">
                                    <span>
                                        <svg viewBox="0 0 12 10" height="10px" width="12px">
                                            <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
                                        </svg>
                                    </span>
                                    <span>To reassistindo</span>
                                </label>
                            </div>
                            <div class="checkbox-wrapper-46">
                                <input type="checkbox" id="rev-spoiler" class="inp-cbx" />
                                <label for="rev-spoiler" class="cbx">
                                    <span>
                                        <svg viewBox="0 0 12 10" height="10px" width="12px">
                                            <polyline points="1.5 6 4.5 9 10.5 1"></polyline>
                                        </svg>
                                    </span>
                                    <span style="color: #ff4444;">Contém spoiler</span>
                                </label>
                            </div>
                        </div>
                        <div class="app-modal-actions" style="margin-top: 18px;">
                            <button class="btn-ghost" id="btn-cancel-review">Cancelar</button>
                            <button class="btn-accent" id="btn-save-review">Salvar Avaliação</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Fecha dropdowns de contexto ao clicar fora
        const closeMenus = (e) => {
            if (!e.target.closest('.ctx-menu-wrapper')) {
                document.querySelectorAll('.ctx-dropdown').forEach((d) => d.classList.remove('show'));
            }
        };
        document.addEventListener('click', closeMenus);
        Router.onLeave(() => document.removeEventListener('click', closeMenus));

        this.bindSocialEvents();
        await this.loadMetadata();
        this.loadReviews();
        this.loadComments();
    },

    async loadMetadata() {
        try {
            let data = null;
            if (this.isAnime) {
                data = await API.fetchExternal(`https://anime-kitsu.strem.fun/meta/anime/${this.baseId}.json`);
            } else {
                let res = await API.request(`/api/meta/series/${this.baseId}`);
                if (res.ok && res.data?.meta) data = res.data;
                else {
                    res = await API.request(`/api/meta/movie/${this.baseId}`);
                    if (res.ok && res.data?.meta) data = res.data;
                }
            }

            if (!data?.meta) {
                const titleEl = document.getElementById('det-title');
                if (titleEl) titleEl.innerText = 'Conteúdo não encontrado.';
                return;
            }

            this.meta = data.meta;
            this.isSeries = this.meta.type === 'series' || (this.meta.videos && this.meta.videos.length > 0);
            this.renderMetaUI();
            await this.checkLibraryStatus();
            await this.checkProgressStatus();
        } catch (err) {
            UI.toast('Erro ao carregar metadados.', 'error');
        }
    },

    renderMetaUI() {
        const m = this.meta;
        const hero = document.getElementById('det-hero-bg');
        if (!hero) return;

        hero.style.backgroundImage = `url('${m.background || m.poster || ''}')`;

        const titleEl = document.getElementById('det-title');
        const logoEl = document.getElementById('det-logo');
        if (m.logo) {
            logoEl.src = m.logo;
            logoEl.classList.remove('hidden');
            titleEl.classList.add('hidden');
        } else {
            titleEl.innerText = m.name;
        }

        document.getElementById('det-year').innerText = m.year || m.releaseInfo || '';
        document.getElementById('det-duration').innerText = m.runtime || (this.isSeries ? 'Série' : '');
        document.getElementById('det-desc').innerText = m.description || 'Sem sinopse disponível.';

        const genresEl = document.getElementById('det-genres');
        genresEl.innerHTML = (m.genres || []).map((g) => `<a class="det-genre-link" data-genre="${this.escapeHtml(g)}">${this.escapeHtml(g)}</a>`).join(' • ');
        genresEl.querySelectorAll('.det-genre-link').forEach((a) => {
            a.onclick = () => Router.navigate(`/search?q=${encodeURIComponent(a.dataset.genre)}`);
        });

        document.getElementById('d-status').innerText = m.status || (this.isSeries ? 'Em andamento' : 'Lançado');
        document.getElementById('d-year').innerText = m.year || m.releaseInfo || '-';
        document.getElementById('d-runtime').innerText = m.runtime || '-';
        document.getElementById('d-country').innerText = m.country || '-';

        if (m.cast?.length) {
            document.getElementById('det-cast-list').innerHTML = m.cast.map((actor) => {
                const initials = actor.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
                return `
                    <div class="det-cast-item">
                        <div class="det-cast-avatar">${initials}</div>
                        <span>${this.escapeHtml(actor)}</span>
                    </div>
                `;
            }).join('');
        }

        if (this.isSeries && m.videos?.length) {
            const validEps = this.isAnime ? [...m.videos] : m.videos.filter((v) => v.season > 0);
            const sorted = (validEps.length ? validEps : [...m.videos])
                .sort((a, b) => (a.season || 0) - (b.season || 0) || (a.episode || 0) - (b.episode || 0));

            const first = sorted[0];
            const firstId = this.isAnime ? `${this.baseId}:${first.episode}` : `${this.baseId}:${first.season}:${first.episode}`;
            const badge = this.isAnime ? `EP${first.episode}` : `T${first.season}E${first.episode}`;

            document.getElementById('det-play-text').innerText = `Assistir ${badge}`;
            document.getElementById('det-play-btn').onclick = () => Router.navigate(`/watch/${firstId}`);

            document.getElementById('det-seasons-section').classList.remove('hidden');
            this.renderSeasons(m.videos);
        } else {
            document.getElementById('det-play-btn').onclick = () => Router.navigate(`/watch/${this.baseId}`);
        }

        // Discord Rich Presence
        if (window.electronAPI?.updateDetails) {
            let category = 'Filme';
            if (this.isAnime) category = 'Anime';
            else if (this.isSeries) category = 'Série';
            window.electronAPI.updateDetails({
                name: m.name,
                category,
                coverUrl: m.poster || m.background || 'icon'
            });
        }
    },

    renderSeasons(episodes) {
        const tabs = document.getElementById('det-season-tabs');
        const grid = document.getElementById('det-ep-grid');
        const normalized = episodes.map((ep) => ({ ...ep, season: ep.season || 1 }));
        const seasons = [...new Set(normalized.map((e) => e.season))].sort((a, b) => a - b);

        const showSeason = (sNum) => {
            tabs.querySelectorAll('.det-season-btn').forEach((b) => {
                b.classList.toggle('active', Number(b.dataset.season) === Number(sNum));
            });

            const eps = normalized.filter((e) => e.season === Number(sNum));
            const fallback = 'https://cdn.shardcloud.app/6c0743fd-f92d-4c11-9da2-49ccd8548bd1/no_thumb.png';

            grid.innerHTML = eps.map((ep) => {
                const epId = this.isAnime ? `${this.baseId}:${ep.episode}` : `${this.baseId}:${ep.season}:${ep.episode}`;
                const badge = this.isAnime ? `EP${ep.episode}` : `T${ep.season} E${ep.episode}`;
                const title = ep.title || ep.name || `Episódio ${ep.episode}`;
                const thumb = (ep.thumbnail && ep.thumbnail !== '404') ? ep.thumbnail : (this.meta.background || this.meta.poster || fallback);

                return `
                    <div class="det-ep-card" data-epid="${epId}">
                        <div class="det-ep-thumb">
                            <img src="${thumb}" loading="lazy" onerror="this.src='${fallback}'">
                            <span class="det-ep-badge">${badge}</span>
                        </div>
                        <h4>${this.escapeHtml(title)}</h4>
                        <p>${this.escapeHtml(ep.description || 'Sem sinopse disponível.')}</p>
                    </div>
                `;
            }).join('');

            grid.querySelectorAll('.det-ep-card').forEach((card) => {
                card.onclick = () => Router.navigate(`/watch/${card.dataset.epid}`);
            });
            grid.scrollLeft = 0;
        };

        if (!this.isAnime && seasons.length > 1) {
            tabs.classList.remove('hidden');
            tabs.innerHTML = seasons.map((s) => `<button class="det-season-btn" data-season="${s}">Temporada ${s}</button>`).join('');
            tabs.querySelectorAll('.det-season-btn').forEach((btn) => {
                btn.onclick = () => showSeason(btn.dataset.season);
            });
        }

        document.getElementById('ep-left').onclick = () => grid.scrollBy({ left: -650, behavior: 'smooth' });
        document.getElementById('ep-right').onclick = () => grid.scrollBy({ left: 650, behavior: 'smooth' });
        grid.addEventListener('scroll', () => {
            document.getElementById('ep-left').classList.toggle('visible', grid.scrollLeft > 10);
        });

        showSeason(seasons[0]);
    },

    async checkLibraryStatus() {
        const res = await API.request('/api/library');
        if (!res.ok) return;
        const lib = typeof res.data.library === 'string' ? JSON.parse(res.data.library) : (res.data.library || []);
        this.inLibrary = lib.some((i) => i.id === this.meta.id);
        this.updateLibraryBtn();
    },

    updateLibraryBtn() {
        const btn = document.getElementById('det-lib-btn');
        if (!btn) return;
        btn.innerHTML = this.inLibrary ? '<i class="ri-check-line"></i>' : '<i class="ri-add-line"></i>';
        btn.onclick = () => this.toggleLibrary();
    },

    async toggleLibrary() {
        if (!this.meta) return;
        const res = await API.request('/api/library');
        let lib = typeof res.data?.library === 'string' ? JSON.parse(res.data.library) : (res.data?.library || []);

        if (!this.inLibrary) {
            lib.push({
                id: this.meta.id,
                name: this.meta.name,
                poster: this.meta.poster,
                background: this.meta.background,
                type: this.isSeries ? 'series' : 'movie'
            });
            this.inLibrary = true;
            UI.toast('Adicionado à Minha Lista', 'success');
        } else {
            lib = lib.filter((i) => i.id !== this.meta.id);
            this.inLibrary = false;
            UI.toast('Removido da Minha Lista', 'info');
        }

        await API.request('/api/library', { method: 'POST', body: { library: lib } });
        this.updateLibraryBtn();
    },

    async checkProgressStatus() {
        const res = await API.request('/api/progress');
        if (!res.ok) return;
        const item = (res.data?.progress || []).find((p) => p.baseId === this.baseId);
        if (!item) return;

        const mins = Math.floor(item.currentTime / 60);
        const textEl = document.getElementById('det-play-text');
        const btnEl = document.getElementById('det-play-btn');
        if (!textEl || !btnEl) return;

        if (item.type === 'movie') {
            textEl.innerText = `Continuar (${mins} min)`;
        } else {
            const parts = item.streamId.split(':');
            const badge = item.streamId.startsWith('kitsu:') ? `EP${parts[2] || parts[1]}` : `T${parts[1]} E${parts[2]}`;
            textEl.innerText = `Continuar ${badge} (${mins} min)`;
        }
        btnEl.onclick = () => Router.navigate(`/watch/${item.streamId}`);
    },

    bindSocialEvents() {
        const tabRev = document.getElementById('tab-reviews');
        const tabCom = document.getElementById('tab-comments');
        const panelRev = document.getElementById('panel-reviews');
        const panelCom = document.getElementById('panel-comments');

        tabRev.onclick = () => {
            tabRev.classList.add('active'); tabCom.classList.remove('active');
            panelRev.classList.remove('hidden'); panelCom.classList.add('hidden');
        };
        tabCom.onclick = () => {
            tabCom.classList.add('active'); tabRev.classList.remove('active');
            panelCom.classList.remove('hidden'); panelRev.classList.add('hidden');
        };

        // Filtro de ordenação (corrigido!)
        document.getElementById('review-sort').onchange = () => this.loadReviews();

        // Modal de Review
        const modal = document.getElementById('review-modal');
        document.getElementById('btn-open-review').onclick = () => {
            this.currentRating = 0;
            this.updateStarPicker(0);
            document.getElementById('rev-text').value = '';
            document.getElementById('rev-watched').checked = true;
            document.getElementById('rev-rewatched').checked = false;
            document.getElementById('rev-spoiler').checked = false;
            modal.classList.remove('hidden');
        };
        document.getElementById('btn-cancel-review').onclick = () => modal.classList.add('hidden');

        // Picker de meia estrela
        const picker = document.getElementById('star-picker');
        const calcStar = (e) => {
            const star = e.target.closest('i');
            if (!star) return null;
            const rect = star.getBoundingClientRect();
            const isHalf = (e.clientX - rect.left) < (rect.width / 2);
            const val = Number(star.dataset.val);
            return isHalf ? val - 0.5 : val;
        };
        picker.onmousemove = (e) => { const v = calcStar(e); if (v !== null) this.updateStarPicker(v); };
        picker.onmouseleave = () => this.updateStarPicker(this.currentRating);
        picker.onclick = (e) => { const v = calcStar(e); if (v !== null) { this.currentRating = v; this.updateStarPicker(v); } };

        document.getElementById('btn-save-review').onclick = async () => {
            const text = document.getElementById('rev-text').value.trim();
            if (!text) return UI.toast('Escreva algo na sua avaliação!', 'warning');

            const res = await API.request('/api/reviews', {
                method: 'POST',
                body: {
                    item_id: this.baseId,
                    rating: this.currentRating || 1,
                    review_text: text,
                    watched: document.getElementById('rev-watched').checked,
                    rewatched: document.getElementById('rev-rewatched').checked,
                    has_spoiler: document.getElementById('rev-spoiler').checked
                }
            });
            if (res.ok) {
                modal.classList.add('hidden');
                UI.toast('Avaliação salva!', 'success');
                this.loadReviews();
            }
        };

        // Novo comentário
        document.getElementById('btn-post-comment').onclick = () => this.postComment();
        document.getElementById('new-comment-input').onkeydown = (e) => {
            if (e.key === 'Enter') this.postComment();
        };
    },

    updateStarPicker(val) {
        document.querySelectorAll('#star-picker i').forEach((star) => {
            const v = Number(star.dataset.val);
            if (val >= v) star.className = 'ri-star-fill';
            else if (val >= v - 0.5) star.className = 'ri-star-half-fill';
            else star.className = 'ri-star-line';
        });
        document.getElementById('rating-display').innerText = `${Number(val).toFixed(1)}/5`;
    },

    async loadReviews() {
        const sort = document.getElementById('review-sort')?.value || 'recent';
        const res = await API.request(`/api/reviews/${this.baseId}?sort=${sort}`);
        const listEl = document.getElementById('reviews-list');
        if (!res.ok || !listEl) return;

        const reviews = Array.isArray(res.data) ? res.data : [];
        document.getElementById('count-reviews').innerText = reviews.length;

        const avgEl = document.getElementById('det-avg-rating');
        if (reviews.length > 0) {
            const avg = (reviews.reduce((a, r) => a + Number(r.rating), 0) / reviews.length).toFixed(1);
            avgEl.innerHTML = `<i class="ph-fill ph-star"></i> ${avg}/5`;
            avgEl.classList.remove('hidden');
        } else {
            avgEl.classList.add('hidden');
        }

        if (!reviews.length) {
            listEl.innerHTML = '<p class="muted-center">Nenhuma avaliação ainda. Seja o primeiro!</p>';
            return;
        }

        listEl.innerHTML = reviews.map((r) => {
            const isOwner = API.user && r.username === API.user.username;
            const avatar = r.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.username)}&background=random`;
            const body = r.has_spoiler
                ? `<div class="spoiler-box" onclick="this.nextElementSibling.classList.remove('hidden');this.remove()"><i class="ph-bold ph-warning"></i> Contém spoilers. Clique para revelar.</div><p class="hidden">${this.escapeHtml(r.review_text)}</p>`
                : `<p>${this.escapeHtml(r.review_text)}</p>`;

            return `
                <div class="social-card" data-rev-id="${r.id}">
                    <div class="social-head">
                        <img src="${avatar}" class="social-avatar" onclick="Router.navigate('/profile/${r.username}')">
                        <strong class="social-user" onclick="Router.navigate('/profile/${r.username}')">${this.escapeHtml(r.username)}</strong>
                        ${r.verification_type === 'blue' ? '<i class="ph-fill ph-seal-check" style="color:#1da1f2"></i>' : ''}
                        <span class="social-stars">${this.renderStars(Number(r.rating))} <strong>${Number(r.rating).toFixed(1)}</strong></span>
                        ${isOwner ? `
                            <div class="ctx-menu-wrapper">
                                <button class="ctx-btn" onclick="this.nextElementSibling.classList.toggle('show')"><i class="ri-more-2-fill"></i></button>
                                <div class="ctx-dropdown">
                                    <button data-act="edit-rev">Editar</button>
                                    <button class="danger" data-act="del-rev">Apagar</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                    <div class="social-body">${body}</div>
                    <div class="social-foot">
                        <button class="like-btn ${r.user_liked ? 'liked' : ''}" data-act="like-rev">
                            <i class="${r.user_liked ? 'ph-fill' : 'ph-bold'} ph-heart"></i> ${r.likes_count || 0}
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        reviews.forEach((r) => {
            const card = listEl.querySelector(`[data-rev-id="${r.id}"]`);
            if (!card) return;
            card.querySelector('[data-act="like-rev"]').onclick = () => this.toggleLike(r.id, 'review');

            const editBtn = card.querySelector('[data-act="edit-rev"]');
            if (editBtn) {
                editBtn.onclick = () => {
                    this.currentRating = Number(r.rating);
                    this.updateStarPicker(this.currentRating);
                    document.getElementById('rev-text').value = r.review_text;
                    document.getElementById('rev-watched').checked = r.watched;
                    document.getElementById('rev-rewatched').checked = r.rewatched;
                    document.getElementById('rev-spoiler').checked = r.has_spoiler;
                    document.getElementById('review-modal').classList.remove('hidden');
                };
            }

            const delBtn = card.querySelector('[data-act="del-rev"]');
            if (delBtn) {
                delBtn.onclick = async () => {
                    const ok = await UI.confirm({ title: 'Apagar Avaliação', message: 'Deseja apagar sua avaliação?', confirmText: 'Apagar' });
                    if (!ok) return;
                    const delRes = await API.request('/api/reviews/delete', { method: 'POST', body: { id: r.id } });
                    if (delRes.ok) this.loadReviews();
                };
            }
        });
    },

    async postComment(parentId = null, textOverride = null, spoilerOverride = false) {
        const input = document.getElementById('new-comment-input');
        const text = textOverride !== null ? textOverride : input.value.trim();
        const hasSpoiler = textOverride !== null ? spoilerOverride : document.getElementById('new-comment-spoiler').checked;
        if (!text) return;

        const res = await API.request('/api/comments', {
            method: 'POST',
            body: { item_id: this.baseId, comment_text: text, parent_id: parentId, has_spoiler: hasSpoiler }
        });
        if (res.ok) {
            if (!parentId) {
                input.value = '';
                document.getElementById('new-comment-spoiler').checked = false;
            }
            this.loadComments();
        }
    },

    async loadComments() {
        const res = await API.request(`/api/comments/${this.baseId}`);
        const listEl = document.getElementById('comments-list');
        if (!res.ok || !listEl) return;

        const comments = Array.isArray(res.data) ? res.data : [];
        document.getElementById('count-comments').innerText = comments.length;

        if (!comments.length) {
            listEl.innerHTML = '<p class="muted-center">Nenhum comentário ainda.</p>';
            return;
        }

        const mains = comments.filter((c) => !c.parent_id);
        const replies = comments.filter((c) => c.parent_id);

        const buildCard = (c, isReply = false) => {
            const isOwner = API.user && c.username === API.user.username;
            const avatar = c.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.username)}&background=random`;
            const body = c.has_spoiler
                ? `<div class="spoiler-box" onclick="this.nextElementSibling.classList.remove('hidden');this.remove()"><i class="ph-bold ph-warning"></i> Contém spoilers. Clique para revelar.</div><p class="hidden">${this.escapeHtml(c.comment_text)}</p>`
                : `<p>${this.escapeHtml(c.comment_text)}</p>`;

            return `
                <div class="social-card ${isReply ? 'is-reply' : ''}" data-com-id="${c.id}">
                    <div class="social-head">
                        <img src="${avatar}" class="social-avatar" onclick="Router.navigate('/profile/${c.username}')">
                        <strong class="social-user" onclick="Router.navigate('/profile/${c.username}')">${this.escapeHtml(c.username)}</strong>
                        ${c.verification_type === 'blue' ? '<i class="ph-fill ph-seal-check" style="color:#1da1f2"></i>' : ''}
                        ${isOwner ? `
                            <div class="ctx-menu-wrapper">
                                <button class="ctx-btn" onclick="this.nextElementSibling.classList.toggle('show')"><i class="ri-more-2-fill"></i></button>
                                <div class="ctx-dropdown">
                                    <button data-act="edit-com">Editar</button>
                                    <button class="danger" data-act="del-com">Apagar</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                    <div class="social-body">${body}</div>
                    <div class="social-foot">
                        <button class="like-btn ${c.user_liked ? 'liked' : ''}" data-act="like-com">
                            <i class="${c.user_liked ? 'ph-fill' : 'ph-bold'} ph-heart"></i> ${c.likes_count || 0}
                        </button>
                        ${!isReply ? `<button class="like-btn" data-act="reply-toggle"><i class="ph-bold ph-chat-circle"></i> Responder</button>` : ''}
                    </div>
                    ${!isReply ? `
                        <div class="reply-box hidden" id="reply-box-${c.id}">
                            <input type="text" id="reply-input-${c.id}" placeholder="Escreva uma resposta...">
                            <button class="btn-accent" data-act="send-reply">Enviar</button>
                        </div>
                    ` : ''}
                </div>
            `;
        };

        listEl.innerHTML = mains.map((c) => {
            const kids = replies.filter((r) => r.parent_id === c.id).map((r) => buildCard(r, true)).join('');
            return buildCard(c, false) + kids;
        }).join('');

        comments.forEach((c) => {
            const card = listEl.querySelector(`[data-com-id="${c.id}"]`);
            if (!card) return;
            card.querySelector('[data-act="like-com"]').onclick = () => this.toggleLike(c.id, 'comment');

            const replyToggle = card.querySelector('[data-act="reply-toggle"]');
            if (replyToggle) {
                replyToggle.onclick = () => document.getElementById(`reply-box-${c.id}`).classList.toggle('hidden');
                card.querySelector('[data-act="send-reply"]').onclick = () => {
                    const val = document.getElementById(`reply-input-${c.id}`).value.trim();
                    if (val) this.postComment(c.id, val, false);
                };
            }

            const editBtn = card.querySelector('[data-act="edit-com"]');
            if (editBtn) {
                editBtn.onclick = async () => {
                    const updated = await UI.prompt({
                        title: 'Editar Comentário',
                        message: 'Atualize o texto do seu comentário:',
                        defaultValue: c.comment_text
                    });
                    if (updated) {
                        const r = await API.request('/api/comments/edit', {
                            method: 'POST',
                            body: { id: c.id, comment_text: updated, has_spoiler: c.has_spoiler }
                        });
                        if (r.ok) this.loadComments();
                    }
                };
            }

            const delBtn = card.querySelector('[data-act="del-com"]');
            if (delBtn) {
                delBtn.onclick = async () => {
                    const ok = await UI.confirm({ title: 'Apagar Comentário', message: 'Deseja apagar este comentário?', confirmText: 'Apagar' });
                    if (!ok) return;
                    const r = await API.request('/api/comments/delete', { method: 'POST', body: { id: c.id } });
                    if (r.ok) this.loadComments();
                };
            }
        });
    },

    async toggleLike(targetId, targetType) {
        const res = await API.request('/api/likes/toggle', {
            method: 'POST',
            body: { target_id: targetId, target_type: targetType }
        });
        if (res.ok) {
            if (targetType === 'review') this.loadReviews();
            else this.loadComments();
        }
    }
};