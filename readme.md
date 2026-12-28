<!-- 
    Esquema de tamanhos de ícone:

    Phosphor Icons:
    - Título (#): 24px
    - Título (##): 24px
    - Título (###): 16px

    Remix Icons:
    - Parágrafo: style="width: 15;"  hhj
-->

<p align="center">
  <img src="./assets/foooly_play.png" width="200" alt="Filekit Logo" />
</p>

<p align="center">
  Um aplicativo em <b>Electron + Node.js</b> para você assistir a seus filmes, séries animes e tv usando seus addons favoritos do Stremio ou Nuvio. Um Projeto independende, nenhum fork do stremio ou nuvio foi usado, somente o meios de tradução disponibilizados pelo próprio Stremio.
</p>

<p align="center">
  <a href="https://github.com/spruceewood/FooolyPlayDesktop/releases">
    <img src="https://img.shields.io/github/v/release/spruceewood/FooolyPlayDasktop?label=%C3%BAltima%20vers%C3%A3o&color=orange&style=for-the-badge" alt="Release" />
  </a>
  <img src="https://img.shields.io/badge/Electron-v30-blue?style=for-the-badge" alt="Electron" />
  <img src="https://img.shields.io/badge/Node.js-v20-green?style=for-the-badge" alt="Node.js" />
</p>

> [!NOTE]
> Foooly Play não hospeda nada, todo o "conteúdo" é obtido através de addons externos da comunidade. Todos os addons podem ser obtidos facilmente na internet. Não nos responsabilizamos o comportamento do usuário de como vai e/ou disponilizar o conteúdo por meio desse aplicativo ou repositório. [Termos se aplicam](https://support.foooly.com/56248118603/66094414417).

# ❤️ Doe
Considere doar para esse projeto de vários do ecossistema Foooly
### [Doar](https://foooly.com/doar)

## 🧩 Quais addons são suportados?

A maioria é compatível com a biblioteca de addons: [Stremio-Addons.net](https://stremio-addons.net/)

## 🔍 Como usar?

Crie sua conta gratuitamente (a sua conta não é atrelada ao foooly ID)
- Biblioteca, addons e continue assistindo são sincronizados na sua conta foooly Play.
- Você pode sincronizar addons manualmente.

### 🎨 Customizações:
- Ative o **Modo Desenvolvedor** para:
    - 🖌️ Customizar o CSS;
    - ⚙️ Adicionar Scripts JavaScript (⚠️ Talvez seja necessário reinicialização. Cole scripts confiáveis, scripts desconfiaveis pode colocar sua conta em risco. Prossiga com cautela)
    - 🔤 Estilize as legendas

### 💪 Desempenho
- 🍃 **Modo Eco**
    - Quando o Modo Eco está ativado, as animações, efeitos visuais e certas funções são desabilitadas.
- 🪧 **Bandeja Ultraleve**
    - Quando a Bandeja Ultraleve está ativa, quando minimizar o Foooly Play, o electron destroi a janela quando não utilizada, isso fará com que o app não rode em segundo plano consumindo recursos do seu sistema.
- 🔩 **Aceleração de Hardware**
    - (Opcional - Ativo por padrão): Em computadores mais limitados, o recomendado é desativar essa opção para uma melhor experiência.

### 🎲 Discord Rich Presence
- Ativado por padrão (Opcional, desative quando quiser)

## 📈 Estatísticas

#### ➖ Padrão: Modo Eco desativado, Modo ultraleve desativado, Aceleração de hardware ligado
|Função | Consumo (MB) | Em 2° Plano (MB) | Processos (n°) | ■ | 
|-------|-------|-------|-------|-------|
| Aberto | 135,2 | 102,4 | 4 | 🟢 |
| Assistindo | 175,6 | - | 5 | 🟢 |
| Vídeo pausado | 145,9 | 143,0 | 5 | 🟢 |

#### 🔩 Modo Eco desativado, Modo ultraleve desativado, Aceleração de hardware desativado
|Função | Consumo (MB) | Em 2° Plano (MB) | Processos (n°) | ■ | 
|-------|-------|-------|-------|-------|
| Aberto | 152,4 | 122,0 | 4 | 🟢 |
| Assistindo | 176,3 | 174,2 | 5 | 🔵 |
| Vídeo pausado | 156,8 | 155,2 | 5 | 🟢 |

#### 🍃 Modo Eco ativado, Modo ultraleve desativado, aceleração de hardware ligado
|Função | Consumo (MB) | Em 2° Plano (MB) | Processos (n°) | ■ | 
|-------|-------|-------|-------|-------|
| Aberto | 120,9 | 117,6 | 4 | 🔵 |
| Assistindo | 163,1 | 174,4 | 5 | 🟢 |
| Vídeo pausado | 154,8 | 152,1 | 5 | 🔵 |

#### ❇️ Modo Eco ativado, Modo ultraleve ativado, aceleração de hardware ligado
|Função | Consumo (MB) | Em 2° Plano (MB) | Processos (n°) | ■ | 
|-------|-------|-------|-------|-------|
| Aberto | 101,9 | 100,6 | 4 | 🔵 |
| Assistindo | 140,5 | 128,9 | 5 | 🔵 |
| Vídeo pausado | 124,8 | 112,3 | 5 | 🔵 |

### ℹ️ Sobre o teste
    Windows 11 Home (Versão: 26H2 - OS: 26300.10253)
    Aplicativos abertos: 7 (Whatsapp, Discord, Brave, Spotify, Powertoys, VS Code)
    Data do teste: 27/12/2026, 2:00 AM - Domingo
    RAM instalada: 12 GB
    Placa de vídeo: GTX 1060 3 GB
    Placa-mãe: H310M M.2

> [!WARNING]
> *Os testes podem variar de computador para computador de acordo com suas especificações, sistema operacional e o total de aplicativos abertos. Não tome essa tabela como valores cravados e corretos. Sempre verifique a disponibilidade em seu ambiente de uso.*

---

### ℹ️ **Criado por**

**Spruceewood**  

[Seguir no Instagram](https://instagram.com/spruceewood)<br>
[Foooly Play Web](https://play.foooly.com)<br>
[Doe e suporte o projeto](https://foooly.com/doar)

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](license) para mais detalhes.

---

<p align="center">
  <sub>© 2026-2027 Foooly Play. Powered by Spruceewood</sub>
</p>
