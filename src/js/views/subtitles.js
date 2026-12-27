window.Views = window.Views || {};

window.Views.subtitles = {
    async render(container) {
        container.innerHTML = `
            <div class="settings-page">
                <div class="settings-header-row">
                    <h1>Personalizar Legendas</h1>
                    <p class="muted">As alterações são sincronizadas na sua conta e aplicadas no player.</p>
                </div>

                <div class="sub-preview-box">
                    <div id="sub-preview-pos" class="sub-pos pos-bottom-center">
                        <span id="sub-preview-inner">Esta é uma legenda de exemplo.<br>Ficará assim no player!</span>
                    </div>
                </div>

                <div class="sub-grid">
                    <!-- Fonte e Cores -->
                    <section class="stg-card" style="padding:18px;">
                        <h3 style="margin:0 0 14px;"><i class="ri-text"></i> Fonte e Cores</h3>
                        <label class="sub-field">Cor do Texto
                            <input type="color" id="sub-color" value="#ffffff">
                        </label>
                        <label class="sub-field">Peso da Fonte: <strong id="sub-w-val">400</strong>
                            <input type="range" id="sub-weight" min="100" max="800" step="100" value="400">
                        </label>
                        <div class="det-check-row" style="margin-top:10px;">
                            <label class="det-check"><input type="checkbox" id="sub-italic"> Itálico</label>
                            <label class="det-check"><input type="checkbox" id="sub-underline"> Sublinhado</label>
                        </div>
                    </section>

                    <!-- Posição e Fundo -->
                    <section class="stg-card" style="padding:18px;">
                        <h3 style="margin:0 0 14px;"><i class="ri-layout-bottom-line"></i> Posição e Fundo</h3>
                        <label class="sub-field">Posição na Tela
                            <select id="sub-pos" class="det-select">
                                <option value="bottom-center">Inferior Centro</option>
                                <option value="bottom-left">Inferior Esquerda</option>
                                <option value="bottom-right">Inferior Direita</option>
                                <option value="top-center">Topo Centro</option>
                                <option value="top-left">Topo Esquerda</option>
                                <option value="top-right">Topo Direita</option>
                                <option value="center">Centro da Tela</option>
                            </select>
                        </label>
                        <label class="sub-field">Cor do Fundo
                            <input type="color" id="sub-bg" value="#000000">
                        </label>
                        <label class="sub-field">Opacidade do Fundo: <strong id="sub-bg-op-val">0</strong>
                            <input type="range" id="sub-bg-op" min="0" max="1" step="0.1" value="0">
                        </label>
                    </section>

                    <!-- Efeitos: Sombra e Contorno -->
                    <section class="stg-card" style="padding:18px; grid-column: 1 / -1;">
                        <h3 style="margin:0 0 14px;"><i class="ri-magic-line"></i> Efeitos (Sombra e Contorno)</h3>

                        <div class="sub-grid" style="margin-bottom: 12px;">
                            <label class="sub-field">Tipo de Efeito
                                <select id="sub-style" class="det-select">
                                    <option value="none">Nenhum</option>
                                    <option value="shadow" selected>Sombra</option>
                                    <option value="outline">Contorno</option>
                                </select>
                            </label>

                            <label class="sub-field" id="sub-effect-color-wrap">Cor do Efeito (Sombra/Contorno)
                                <input type="color" id="sub-effect-color" value="#000000">
                            </label>
                        </div>

                        <!-- Painel de Sombra -->
                        <div id="sub-panel-shadow" class="sub-grid">
                            <label class="sub-field">Intensidade (Opacidade): <strong id="sh-op-val">0.8</strong>
                                <input type="range" id="sub-sh-op" min="0" max="1" step="0.1" value="0.8">
                            </label>
                            <label class="sub-field">Distância: <strong id="sh-dist-val">2px</strong>
                                <input type="range" id="sub-sh-dist" min="0" max="15" step="1" value="2">
                            </label>
                            <label class="sub-field">Desfoque (Blur): <strong id="sh-blur-val">3px</strong>
                                <input type="range" id="sub-sh-blur" min="0" max="15" step="1" value="3">
                            </label>
                            <label class="sub-field">Ângulo: <strong id="sh-ang-val">45°</strong>
                                <input type="range" id="sub-sh-ang" min="0" max="360" step="5" value="45">
                            </label>
                        </div>

                        <!-- Painel de Contorno -->
                        <div id="sub-panel-outline" class="hidden">
                            <label class="sub-field" style="max-width: 320px;">Espessura do Contorno: <strong id="out-thick-val">3px</strong>
                                <input type="range" id="sub-out-thick" min="1" max="4" step="1" value="2">
                            </label>
                        </div>
                    </section>
                </div>

                <button class="btn-accent" id="btn-save-sub" style="width:100%; margin-top:14px;">Salvar Configurações</button>
            </div>
        `;

        const els = {
            color: document.getElementById('sub-color'),
            weight: document.getElementById('sub-weight'),
            italic: document.getElementById('sub-italic'),
            underline: document.getElementById('sub-underline'),
            pos: document.getElementById('sub-pos'),
            bg: document.getElementById('sub-bg'),
            bgOp: document.getElementById('sub-bg-op'),
            style: document.getElementById('sub-style'),
            effectColor: document.getElementById('sub-effect-color'),
            shOp: document.getElementById('sub-sh-op'),
            shDist: document.getElementById('sub-sh-dist'),
            shBlur: document.getElementById('sub-sh-blur'),
            shAng: document.getElementById('sub-sh-ang'),
            outThick: document.getElementById('sub-out-thick'),
            previewInner: document.getElementById('sub-preview-inner'),
            previewPos: document.getElementById('sub-preview-pos')
        };

        const hexToRgba = (hex, alpha) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        };

        const generateEffectCSS = () => {
            if (els.style.value === 'none') return 'none';

            if (els.style.value === 'shadow') {
                const alpha = parseFloat(els.shOp.value);
                const rgba = hexToRgba(els.effectColor.value, isNaN(alpha) ? 0.8 : alpha);
                const dist = Number(els.shDist.value) || 0;
                const blur = Number(els.shBlur.value) || 0;
                const rad = (Number(els.shAng.value) || 0) * (Math.PI / 180);
                const x = (Math.cos(rad) * dist).toFixed(2);
                const y = (Math.sin(rad) * dist).toFixed(2);

                const layer = `${x}px ${y}px ${blur}px ${rgba}`;
                return `${layer}, ${layer}`;
            }

            if (els.style.value === 'outline') {
                const color = els.effectColor.value;
                const t = Number(els.outThick.value) || 1;
                const shadows = [];
                for (let i = 0; i < 360; i += 22.5) {
                    const rad = i * (Math.PI / 180);
                    const x = (Math.cos(rad) * t).toFixed(2);
                    const y = (Math.sin(rad) * t).toFixed(2);
                    shadows.push(`${x}px ${y}px 0 ${color}`);
                }
                return shadows.join(', ');
            }

            return 'none';
        };

        const toggleEffectPanels = () => {
            const val = els.style.value;
            document.getElementById('sub-panel-shadow').classList.toggle('hidden', val !== 'shadow');
            document.getElementById('sub-panel-outline').classList.toggle('hidden', val !== 'outline');
            document.getElementById('sub-effect-color-wrap').classList.toggle('hidden', val === 'none');
            updatePreview();
        };

        const updatePreview = () => {
            document.getElementById('sub-w-val').innerText = els.weight.value;
            document.getElementById('sub-bg-op-val').innerText = els.bgOp.value;
            document.getElementById('sh-op-val').innerText = els.shOp.value;
            document.getElementById('sh-dist-val').innerText = `${els.shDist.value}px`;
            document.getElementById('sh-blur-val').innerText = `${els.shBlur.value}px`;
            document.getElementById('sh-ang-val').innerText = `${els.shAng.value}°`;
            document.getElementById('out-thick-val').innerText = `${els.outThick.value}px`;

            els.previewInner.style.color = els.color.value;
            els.previewInner.style.fontWeight = els.weight.value;
            els.previewInner.style.fontStyle = els.italic.checked ? 'italic' : 'normal';
            els.previewInner.style.textDecoration = els.underline.checked ? 'underline' : 'none';
            els.previewInner.style.backgroundColor = hexToRgba(els.bg.value, els.bgOp.value);
            els.previewInner.style.padding = Number(els.bgOp.value) > 0 ? '4px 10px' : '0';
            els.previewInner.style.borderRadius = '4px';
            els.previewInner.style.textShadow = generateEffectCSS();
            els.previewPos.className = `sub-pos pos-${els.pos.value}`;
        };

        Object.values(els).forEach((el) => {
            if (el.tagName === 'INPUT' || el.tagName === 'SELECT') {
                const handler = el === els.style ? toggleEffectPanels : updatePreview;
                el.oninput = handler;
                el.onchange = handler;
            }
        });

        let saved = JSON.parse(localStorage.getItem('foooly_subtitle_settings'));
        if (!saved || !Object.keys(saved).length) {
            const res = await API.request('/api/settings/subtitles');
            if (res.ok && res.data && Object.keys(res.data).length) {
                saved = res.data;
                localStorage.setItem('foooly_subtitle_settings', JSON.stringify(saved));
            }
        }

        if (saved) {
            if (saved.color) els.color.value = saved.color;
            if (saved.weight) els.weight.value = saved.weight;
            els.italic.checked = Boolean(saved.italic);
            els.underline.checked = Boolean(saved.underline);
            if (saved.position) els.pos.value = saved.position;
            if (saved.bgColor) els.bg.value = saved.bgColor;
            if (saved.bgOpacity !== undefined) els.bgOp.value = saved.bgOpacity;
            if (saved.style) els.style.value = saved.style;
            if (saved.effectColor) els.effectColor.value = saved.effectColor;
            if (saved.shadowOpacity !== undefined) els.shOp.value = saved.shadowOpacity;
            if (saved.shadowDist !== undefined) els.shDist.value = saved.shadowDist;
            if (saved.shadowBlur !== undefined) els.shBlur.value = saved.shadowBlur;
            if (saved.shadowAngle !== undefined) els.shAng.value = saved.shadowAngle;
            if (saved.outlineThickness !== undefined) els.outThick.value = saved.outlineThickness;
        }
        toggleEffectPanels();

        document.getElementById('btn-save-sub').onclick = async () => {
            const config = {
                color: els.color.value,
                weight: els.weight.value,
                italic: els.italic.checked,
                underline: els.underline.checked,
                bgColor: els.bg.value,
                bgOpacity: els.bgOp.value,
                position: els.pos.value,
                style: els.style.value,
                effectColor: els.effectColor.value,
                shadowOpacity: els.shOp.value,
                shadowDist: els.shDist.value,
                shadowBlur: els.shBlur.value,
                shadowAngle: els.shAng.value,
                outlineThickness: els.outThick.value
            };

            localStorage.setItem('foooly_subtitle_settings', JSON.stringify(config));
            const res = await API.request('/api/settings/subtitles', { method: 'POST', body: config });
            if (res.ok) UI.toast('Legendas salvas e sincronizadas!', 'success');
            else UI.toast('Salvo apenas localmente.', 'warning');
        };
    }
};