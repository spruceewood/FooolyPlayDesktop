window.Views = window.Views || {};

window.Views.profile = {
    username: '',
    profileData: null,
    editFavorites: [],
    editWatching: [],
    reviewOffset: 0,
    searchTimeout: null,

    async render(container, username) {
        this.username = decodeURIComponent(username);
        this.reviewOffset = 0;

        container.innerHTML = `<div class="muted-center" style="padding:80px;"><i class="ph-light ph-circle-notch loadspin" style="font-size:2.5rem;"></i></div>`;

        const res = await API.request(`/api/profile/${encodeURIComponent(this.username)}`);
        if (!res.ok || !res.data?.userProfile) {
            container.innerHTML = `<div class="muted-center" style="padding:80px;"><h2>Usuário não encontrado</h2></div>`;
            return;
        }

        const { userProfile: u, stats, isOwner } = res.data;
        this.profileData = u;
        const favs = typeof u.favorites === 'string' ? JSON.parse(u.favorites) : (u.favorites || []);
        const watching = typeof u.watching === 'string' ? JSON.parse(u.watching) : (u.watching || []);
        this.editFavorites = [...favs];
        this.editWatching = [...watching];

        const avatar = u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.username)}&background=random`;

        container.innerHTML = `
            <div class="profile-page">
                <div class="prof-banner" style="background-image: url('${u.banner_url || ''}')"></div>

                <div class="prof-head-row">
                    <img src="${avatar}" class="prof-avatar" alt="Avatar">
                    <div class="prof-actions">
                        ${isOwner
                            ? `<button class="btn-outline" id="btn-edit-profile">Editar perfil</button>`
                            : `<button class="${stats.is_following ? 'btn-outline' : 'btn-accent'}" id="btn-follow-user">${stats.is_following ? 'Seguindo' : 'Seguir'}</button>`
                        }
                    </div>
                </div>

                <div class="prof-info">
                    <div class="prof-name">
                        <h1>${u.username}</h1>
                        ${u.verification_type === 'blue' ? '<i class="ph-fill ph-seal-check" style="color:#1da1f2; font-size:2rem;"></i>' : ''}
                        ${u.verification_type === 'yellow' ? '<i class="ph-fill ph-seal-check" style="color:#ffb800; font-size:2rem;"></i>' : ''}
                        ${u.is_private ? '<i class="ph-fill ph-lock" style="color:#888; font-size:1rem;"></i>' : ''}
                    </div>
                    <p class="prof-bio">${u.bio || 'Nenhuma biografia disponível.'}</p>

                    <div class="prof-stats">
                        <span><strong>${stats.total_watched}</strong> Assistidos</span>
                        <span><strong>${stats.total_reviews}</strong> Avaliações</span>
                        <span class="clickable" id="open-following"><strong>${stats.following_count}</strong> Seguindo</span>
                        <span class="clickable" id="open-followers"><strong id="followers-count">${stats.followers_count}</strong> Seguidores</span>
                    </div>
                </div>

                ${favs.length ? `
                    <section class="prof-section">
                        <h3>Favoritos</h3>
                        <div class="prof-media-row">
                            ${favs.map((i) => `<div class="poster-card prof-mini-card" data-id="${i.id}"><img src="${i.poster}" loading="lazy" alt="${i.title}"></div>`).join('')}
                        </div>
                    </section>
                ` : ''}

                ${watching.length ? `
                    <section class="prof-section">
                        <h3>Assistindo atualmente</h3>
                        <div class="prof-media-row">
                            ${watching.map((i) => `<div class="poster-card prof-mini-card" data-id="${i.id}"><img src="${i.poster}" loading="lazy" alt="${i.title}"></div>`).join('')}
                        </div>
                    </section>
                ` : ''}

                <section class="prof-section">
                    <h3>Avaliações Recentes</h3>
                    <div id="prof-reviews-list"></div>
                    <div style="text-align:center; margin-top:16px;">
                        <button class="btn-outline hidden" id="btn-more-reviews">Carregar mais</button>
                    </div>
                </section>

                <!-- Modal Seguidores/Seguindo -->
                <div class="app-modal-overlay hidden" id="follow-modal">
                    <div class="app-modal-box" style="max-width:400px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                            <h3 id="follow-modal-title" style="margin:0;">Seguidores</h3>
                            <button class="p-sheet-close" id="close-follow-modal"><i class="ri-close-line"></i></button>
                        </div>
                        <div id="follow-modal-list" style="max-height:360px; overflow-y:auto;"></div>
                    </div>
                </div>

                <!-- Modal Editar Perfil -->
                ${isOwner ? `
                <div class="app-modal-overlay hidden" id="edit-profile-modal">
                    <div class="app-modal-box" style="max-width:540px; max-height:85vh; overflow-y:auto;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                            <h3 style="margin:0;">Editar Perfil</h3>
                            <button class="p-sheet-close" id="close-edit-modal"><i class="ri-close-line"></i></button>
                        </div>
                        <div class="prof-edit-form">
                            <label>Nome de usuário <input type="text" id="ep-user" value="${u.username}"></label>
                            <label>URL do Avatar <input type="text" id="ep-avatar" value="${u.avatar_url || ''}"></label>
                            <label>URL do Banner <input type="text" id="ep-banner" value="${u.banner_url || ''}"></label>
                            <label>Bio <textarea id="ep-bio" rows="3">${u.bio || ''}</textarea></label>

                            <div>
                                <div style="margin-bottom: 15px;">
                                    <label class="containercheckbox" style="font-size: 18px;">
                                        Perfil Privado
                                        <input type="checkbox" id="ep-private" ${u.is_private ? 'checked' : ''}>
                                        <span class="checkmark"></span>
                                    </label>
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <label class="containercheckbox" style="font-size: 18px;">
                                        Ocultar quem eu sigo
                                        <input type="checkbox" id="ep-hide" ${u.hide_following ? 'checked' : ''}>
                                        <span class="checkmark"></span>
                                    </label>
                                </div>
                            </div>

                            <hr style="border-color:var(--border); width:100%; margin:6px 0;">
                            <label>Adicionar aos Favoritos / Assistindo
                                <input type="text" id="ep-media-search" placeholder="Digite o nome de um filme ou série..." autocomplete="off">
                            </label>
                            <div id="ep-search-results" class="ep-search-results hidden"></div>

                            <small class="muted">Favoritos</small>
                            <div id="ep-fav-chips" class="ep-chips"></div>
                            <small class="muted">Assistindo</small>
                            <div id="ep-watch-chips" class="ep-chips"></div>
                        </div>
                        <div class="app-modal-actions" style="margin-top:18px;">
                            <button class="btn-ghost" id="cancel-edit-modal">Cancelar</button>
                            <button class="btn-accent" id="save-edit-modal">Salvar</button>
                        </div>
                    </div>
                </div>
                ` : ''}
            </div>
        `;

        container.querySelectorAll('.prof-mini-card').forEach((c) => {
            c.onclick = () => Router.navigate(`/details/${c.dataset.id}`);
        });

        document.getElementById('open-following').onclick = () => this.openFollows('following');
        document.getElementById('open-followers').onclick = () => this.openFollows('followers');
        document.getElementById('close-follow-modal').onclick = () => document.getElementById('follow-modal').classList.add('hidden');

        if (isOwner) {
            this.bindEditModal();
        } else {
            const followBtn = document.getElementById('btn-follow-user');
            followBtn.onclick = async () => {
                const r = await API.request('/api/profile/follow', {
                    method: 'POST',
                    body: { followed_username: u.username }
                });
                if (r.ok) {
                    const nowFollowing = r.data.following;
                    followBtn.innerText = nowFollowing ? 'Seguindo' : 'Seguir';
                    followBtn.className = nowFollowing ? 'btn-outline' : 'btn-accent';
                    const countEl = document.getElementById('followers-count');
                    countEl.innerText = Math.max(0, Number(countEl.innerText) + (nowFollowing ? 1 : -1));
                }
            };
        }

        document.getElementById('btn-more-reviews').onclick = () => this.loadReviews();
        this.loadReviews();
    },

    async openFollows(type) {
        const modal = document.getElementById('follow-modal');
        const list = document.getElementById('follow-modal-list');
        document.getElementById('follow-modal-title').innerText = type === 'followers' ? 'Seguidores' : 'Seguindo';
        list.innerHTML = '<p class="muted-center"><i class="ph-light ph-circle-notch loadspin"></i></p>';
        modal.classList.remove('hidden');

        const res = await API.request(`/api/profile/${encodeURIComponent(this.username)}/follows?type=${type}`);
        if (res.status === 403) {
            list.innerHTML = `<p class="muted-center">${this.username} ocultou quem segue.</p>`;
            return;
        }
        const users = (res.ok && Array.isArray(res.data)) ? res.data : [];
        if (!users.length) {
            list.innerHTML = '<p class="muted-center">Nenhum usuário encontrado.</p>';
            return;
        }

        list.innerHTML = users.map((u) => `
            <div class="follow-row" data-u="${u.username}">
                <img src="${u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.username)}&background=random`}">
                <strong>${u.username}</strong>
            </div>
        `).join('');

        list.querySelectorAll('.follow-row').forEach((row) => {
            row.onclick = () => {
                modal.classList.add('hidden');
                Router.navigate(`/profile/${row.dataset.u}`);
            };
        });
    },

    bindEditModal() {
        const modal = document.getElementById('edit-profile-modal');
        document.getElementById('btn-edit-profile').onclick = () => {
            this.renderEditChips();
            modal.classList.remove('hidden');
        };
        document.getElementById('close-edit-modal').onclick = () => modal.classList.add('hidden');
        document.getElementById('cancel-edit-modal').onclick = () => modal.classList.add('hidden');

        const searchInput = document.getElementById('ep-media-search');
        const resultsBox = document.getElementById('ep-search-results');

        searchInput.oninput = () => {
            clearTimeout(this.searchTimeout);
            const q = searchInput.value.trim();
            if (q.length < 3) return resultsBox.classList.add('hidden');

            this.searchTimeout = setTimeout(async () => {
                resultsBox.classList.remove('hidden');
                resultsBox.innerHTML = '<p class="muted-center">Buscando...</p>';
                const [m, s] = await Promise.all([
                    API.request(`/api/catalog/movie/${encodeURIComponent(q)}`),
                    API.request(`/api/catalog/series/${encodeURIComponent(q)}`)
                ]);
                const items = [...(m.data?.metas || []), ...(s.data?.metas || [])].slice(0, 8);
                if (!items.length) {
                    resultsBox.innerHTML = '<p class="muted-center">Nada encontrado.</p>';
                    return;
                }
                resultsBox.innerHTML = '';
                items.forEach((item) => {
                    const row = document.createElement('div');
                    row.className = 'ep-search-item';
                    row.innerHTML = `
                        <img src="${item.poster || ''}">
                        <div style="flex:1;"><strong>${item.name}</strong><span>${item.year || item.releaseInfo || ''}</span></div>
                        <button class="btn-ghost" data-add="fav">Fav +</button>
                        <button class="btn-ghost" data-add="watch">Ver +</button>
                    `;
                    row.querySelector('[data-add="fav"]').onclick = () => {
                        if (!this.editFavorites.some((i) => i.id === item.id)) {
                            this.editFavorites.push({ id: item.id, title: item.name, poster: item.poster });
                            this.renderEditChips();
                        }
                    };
                    row.querySelector('[data-add="watch"]').onclick = () => {
                        if (!this.editWatching.some((i) => i.id === item.id)) {
                            this.editWatching.push({ id: item.id, title: item.name, poster: item.poster });
                            this.renderEditChips();
                        }
                    };
                    resultsBox.appendChild(row);
                });
            }, 450);
        };

        document.getElementById('save-edit-modal').onclick = async () => {
            const payload = {
                username: document.getElementById('ep-user').value.trim(),
                avatar_url: document.getElementById('ep-avatar').value.trim(),
                banner_url: document.getElementById('ep-banner').value.trim(),
                bio: document.getElementById('ep-bio').value.trim(),
                is_private: document.getElementById('ep-private').checked,
                hide_following: document.getElementById('ep-hide').checked,
                favorites: this.editFavorites,
                watching: this.editWatching
            };
            const res = await API.request('/api/profile/edit', { method: 'POST', body: payload });
            if (res.ok) {
                modal.classList.add('hidden');
                await API.checkSession();
                Router.updateShellUser();
                UI.toast('Perfil atualizado!', 'success');
                Router.navigate(`/profile/${res.data.newUsername || this.username}`, false);
            } else {
                UI.toast(res.data?.error || 'Erro ao salvar perfil.', 'error');
            }
        };
    },

    renderEditChips() {
        const draw = (elId, list, type) => {
            const box = document.getElementById(elId);
            box.innerHTML = list.map((item) => `
                <span class="ep-chip">
                    <img src="${item.poster || ''}"> ${item.title.slice(0, 18)}
                    <b data-rm="${item.id}" data-type="${type}">×</b>
                </span>
            `).join('') || '<span class="muted">Vazio</span>';

            box.querySelectorAll('b').forEach((b) => {
                b.onclick = () => {
                    if (b.dataset.type === 'fav') this.editFavorites = this.editFavorites.filter((i) => i.id !== b.dataset.rm);
                    else this.editWatching = this.editWatching.filter((i) => i.id !== b.dataset.rm);
                    this.renderEditChips();
                };
            });
        };
        draw('ep-fav-chips', this.editFavorites, 'fav');
        draw('ep-watch-chips', this.editWatching, 'watch');
    },

    async loadReviews() {
        const listEl = document.getElementById('prof-reviews-list');
        const btnMore = document.getElementById('btn-more-reviews');
        const limit = 10;

        const res = await API.request(`/api/profile/${encodeURIComponent(this.username)}/reviews?limit=${limit}&offset=${this.reviewOffset}`);
        const reviews = (res.ok && Array.isArray(res.data)) ? res.data : [];

        if (this.reviewOffset === 0 && !reviews.length) {
            listEl.innerHTML = '<p class="muted-center">Nenhuma avaliação publicada ainda.</p>';
            return;
        }

        reviews.forEach((r) => {
            const card = document.createElement('div');
            card.className = 'prof-review-card';
            card.innerHTML = `
                <img src="" id="pr-poster-${r.id}" class="prof-rev-poster" loading="lazy">
                <div style="flex:1;">
                    <div class="prof-rev-head">
                        <strong id="pr-title-${r.id}" class="clickable">Carregando...</strong>
                        <span class="social-stars">${Views.details.renderStars(Number(r.rating))} ${Number(r.rating).toFixed(1)}</span>
                    </div>
                    <p class="prof-rev-text">"${Views.details.escapeHtml(r.review_text)}"</p>
                </div>
            `;
            card.onclick = () => Router.navigate(`/details/${r.item_id}`);
            listEl.appendChild(card);

            this.hydrateReviewMeta(r.item_id, r.id);
        });

        this.reviewOffset += reviews.length;
        btnMore.classList.toggle('hidden', reviews.length < limit);
    },

    async hydrateReviewMeta(itemId, reviewId) {
        const isAnime = itemId.startsWith('kitsu:');
        let data = isAnime
            ? await API.fetchExternal(`https://anime-kitsu.strem.fun/meta/anime/${itemId}.json`)
            : (await API.request(`/api/meta/movie/${itemId}`)).data;

        if (!data?.meta && !isAnime) {
            data = (await API.request(`/api/meta/series/${itemId}`)).data;
        }

        const titleEl = document.getElementById(`pr-title-${reviewId}`);
        const imgEl = document.getElementById(`pr-poster-${reviewId}`);
        if (!titleEl) return;

        if (data?.meta) {
            titleEl.innerText = `${data.meta.name}${data.meta.year ? ` (${data.meta.year})` : ''}`;
            if (imgEl && data.meta.poster) imgEl.src = data.meta.poster;
        } else {
            titleEl.innerText = itemId;
        }
    }
};