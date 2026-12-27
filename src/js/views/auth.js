window.Views = window.Views || {};

window.Views.auth = {
    renderLogin(container) {
        window.electronAPI?.setPage('home');

        container.innerHTML = `
            <div class="auth-page">
                <div class="auth-container">
                    <div class="auth-left">
                        <img class="auth-logo" src="./images/foooly_play.png" alt="Foooly Play" onerror="this.style.display='none'">
                        <h1>Filmes, séries, animes e TV <span>do seu jeito.</span></h1>
                    </div>
                    <div class="auth-right">
                        <h2>Entrar na conta</h2>
                        <form class="auth-form" id="login-form">
                            <input type="email" id="login-email" placeholder="Email" required>
                            <input type="password" id="login-pass" placeholder="Senha" required>
                            <p class="auth-error hidden" id="login-error"></p>
                            <button type="submit" class="btn-accent" id="login-submit">Entrar</button>
                        </form>
                        <a class="auth-link" onclick="window.electronAPI.openExternal('https://support.foooly.com/s/MpZti')">
                            <i class="ri-question-fill"></i> Termos e Condições
                        </a>
                        <button class="btn-outline" onclick="Router.navigate('/register')">Criar nova conta</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('login-form').onsubmit = async (e) => {
            e.preventDefault();
            const btn = document.getElementById('login-submit');
            const errEl = document.getElementById('login-error');
            errEl.classList.add('hidden');
            btn.disabled = true;
            btn.innerText = 'Entrando...';

            const email = document.getElementById('login-email').value.trim();
            const pass = document.getElementById('login-pass').value;
            const res = await API.login(email, pass);

            if (res.ok) {
                Router.updateShellUser();
                UI.toast(`Bem-vindo, ${API.user?.username || ''}!`, 'success');
                Router.navigate('/');
            } else {
                errEl.innerText = res.error;
                errEl.classList.remove('hidden');
                btn.disabled = false;
                btn.innerText = 'Entrar';
            }
        };
    },

    renderRegister(container) {
        container.innerHTML = `
            <div class="auth-page">
                <div class="auth-container">
                    <div class="auth-left">
                        <img class="auth-logo" src="./images/foooly_play.png" alt="Foooly Play" onerror="this.style.display='none'">
                        <h1>Filmes, séries, animes e TV <span>do seu jeito.</span></h1>
                    </div>
                    <div class="auth-right">
                        <h2>Criar uma conta</h2>
                        <form class="auth-form" id="register-form">
                            <input type="text" id="reg-user" placeholder="Nome de usuário" minlength="3" maxlength="30" required>
                            <input type="email" id="reg-email" placeholder="Email" required>
                            <input type="password" id="reg-pass" placeholder="Senha (mín. 6 caracteres)" minlength="6" required>
                            <p class="auth-error hidden" id="reg-error"></p>
                            <button type="submit" class="btn-accent" id="reg-submit">Criar conta</button>
                        </form>
                        <button class="btn-outline" onclick="Router.navigate('/login')">Já tenho conta</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('register-form').onsubmit = async (e) => {
            e.preventDefault();
            const btn = document.getElementById('reg-submit');
            const errEl = document.getElementById('reg-error');
            errEl.classList.add('hidden');
            btn.disabled = true;
            btn.innerText = 'Criando...';

            const res = await API.register(
                document.getElementById('reg-user').value.trim(),
                document.getElementById('reg-email').value.trim(),
                document.getElementById('reg-pass').value
            );

            if (res.ok) {
                UI.toast('Conta criada! Agora faça login.', 'success');
                Router.navigate('/login');
            } else {
                errEl.innerText = res.error;
                errEl.classList.remove('hidden');
                btn.disabled = false;
                btn.innerText = 'Criar conta';
            }
        };
    }
};