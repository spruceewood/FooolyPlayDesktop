const { Client } = require('@xhayper/discord-rpc');
const { net } = require('electron');

const clientId = '1570916688357228564';

const ASSETS = {
  icon: 'icon',
  home: 'inicio',
  search: 'pesquisando',
  library: 'biblioteca',
  settings: 'configuracoes',
  details: 'detalhes',
  reproduzindo: 'reproduzindo',
  pausado: 'pausado',
  tv: 'tv'
};

let rpc = new Client({ clientId });
let isRpcEnabled = true;
let isReady = false;
let isConnecting = false;
let lastActivity = null;
let lastSentHash = '';
let rpcTimeout = null;
let updateSeq = 0;

const imageCache = new Map();

async function resolveImageKey(rawUrl, fallbackAsset = ASSETS.icon) {
  if (!rawUrl || typeof rawUrl !== 'string' || !/^https?:\/\//i.test(rawUrl)) {
    return fallbackAsset;
  }

  const cacheKey = `${rawUrl}|${fallbackAsset}`;
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await net.fetch(rawUrl, { method: 'HEAD', signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      imageCache.set(cacheKey, fallbackAsset);
      return fallbackAsset;
    }
  } catch {
    imageCache.set(cacheKey, fallbackAsset);
    return fallbackAsset;
  }

  // Enquadra a imagem no discord
  const squaredUrl = `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&w=512&h=512&fit=contain&cbg=00000000&output=png`;

  const finalKey = squaredUrl.length <= 256
    ? squaredUrl
    : (rawUrl.length <= 256 ? rawUrl : fallbackAsset);

  if (imageCache.size > 150) {
    imageCache.delete(imageCache.keys().next().value);
  }
  imageCache.set(cacheKey, finalKey);
  return finalKey;
}

function scheduleActivityUpdate(activity, fallbackAsset = ASSETS.icon) {
  lastActivity = { activity, fallbackAsset };
  if (!isRpcEnabled || !isReady) return;

  const seq = ++updateSeq;
  if (rpcTimeout) clearTimeout(rpcTimeout);

  rpcTimeout = setTimeout(async () => {
    if (!isRpcEnabled || !isReady || !rpc.user || seq !== updateSeq) return;

    const payload = { ...activity };
    if (payload.largeImageKey && /^https?:\/\//i.test(payload.largeImageKey)) {
      payload.largeImageKey = await resolveImageKey(payload.largeImageKey, fallbackAsset);
    }

    if (seq !== updateSeq || !isRpcEnabled || !isReady || !rpc.user) return;

    const currentHash = JSON.stringify(payload);
    if (currentHash === lastSentHash) return;

    lastSentHash = currentHash;
    rpc.user.setActivity(payload).catch((err) => {
      console.warn('[RPC] Erro ao atualizar atividade:', err.message);
    });
  }, 150);
}

function setDefaultActivity() {
  const activity = {
    details: 'foooly Play',
    state: 'No Início',
    largeImageKey: ASSETS.home,
    largeImageText: 'Foooly Play',
    smallImageKey: ASSETS.icon,
    smallImageText: 'Foooly Play',
    type: 3,
    buttons: [
      { label: 'Assistir no Foooly Play', url: 'https://play.foooly.com' }
    ]
  };

  scheduleActivityUpdate(activity, ASSETS.home);
}

function setActivity(mediaInfo) {
  if (!mediaInfo || !mediaInfo.name) return;

  const isLive = /ao vivo|comercial|tv/i.test(mediaInfo.state || '');
  const fallback = isLive ? ASSETS.tv : ASSETS.icon;

  const activityParams = {
    details: mediaInfo.name,
    state: mediaInfo.state || 'Assistindo',
    largeImageKey: mediaInfo.coverUrl || fallback,
    largeImageText: mediaInfo.name,
    smallImageKey: isLive ? ASSETS.tv : ASSETS.reproduzindo,
    smallImageText: isLive ? 'Ao Vivo' : 'Reproduzindo',
    type: 3,
    instance: false
  };

  if (mediaInfo.startTimestamp && mediaInfo.endTimestamp) {
    activityParams.startTimestamp = Math.round(mediaInfo.startTimestamp / 5000) * 5000;
    activityParams.endTimestamp = Math.round(mediaInfo.endTimestamp / 5000) * 5000;
  }

  scheduleActivityUpdate(activityParams, fallback);
}

function setPauseActivity(mediaInfo) {
  if (!mediaInfo || !mediaInfo.name) return;

  const isLive = /ao vivo|comercial|tv/i.test(mediaInfo.state || '');
  const fallback = isLive ? ASSETS.tv : ASSETS.icon;

  const activityParams = {
    details: mediaInfo.name,
    state: mediaInfo.state ? `${mediaInfo.state} (Pausado)` : 'Pausado',
    largeImageKey: mediaInfo.coverUrl || fallback,
    largeImageText: mediaInfo.name,
    smallImageKey: ASSETS.pausado,
    smallImageText: 'Em pausa',
    type: 3,
    instance: false
  };

  scheduleActivityUpdate(activityParams, fallback);
}

function setDetailsActivity(detailsInfo) {
  if (!detailsInfo || !detailsInfo.name) return;

  const isTv = /tv|canal/i.test(detailsInfo.category || '');
  const fallback = isTv ? ASSETS.tv : ASSETS.details;

  const activityParams = {
    details: `Vendo detalhes de: ${detailsInfo.name}`,
    state: detailsInfo.category || 'Conteúdo',
    largeImageKey: detailsInfo.coverUrl || fallback,
    largeImageText: detailsInfo.name,
    smallImageKey: fallback,
    smallImageText: isTv ? 'Canal de TV' : 'Detalhes',
    type: 3,
    instance: false
  };

  scheduleActivityUpdate(activityParams, fallback);
}

function setPageActivity(pageName) {
  let activityData = {
    largeImageKey: ASSETS.icon,
    largeImageText: 'Foooly Play',
    smallImageKey: ASSETS.icon,
    smallImageText: 'Foooly Play',
    type: 3
  };

  switch (pageName) {
    case 'home':
      setDefaultActivity();
      return;
    case 'searching':
      activityData = { ...activityData, details: 'Buscando títulos...', state: 'No Foooly Play', largeImageKey: ASSETS.search };
      break;
    case 'settings':
      activityData = { ...activityData, details: 'Nas Configurações', state: 'Ajustando preferências', largeImageKey: ASSETS.settings };
      break;
    case 'library':
      activityData = { ...activityData, details: 'Minha Lista', state: 'Escolhendo o que assistir', largeImageKey: ASSETS.library };
      break;
    default:
      setDefaultActivity();
      return;
  }

  scheduleActivityUpdate(activityData, activityData.largeImageKey);
}

function clearActivity() {
  setDefaultActivity();
}

function toggleRPC(enabled) {
  isRpcEnabled = enabled;
  if (!isRpcEnabled) {
    if (rpcTimeout) clearTimeout(rpcTimeout);
    lastSentHash = '';
    if (isReady) {
      rpc.user?.clearActivity().catch(console.error);
    }
  } else {
    if (!isReady) {
      connectRPC();
    } else if (lastActivity) {
      scheduleActivityUpdate(lastActivity.activity, lastActivity.fallbackAsset);
    } else {
      setDefaultActivity();
    }
  }
}

rpc.on('ready', () => {
  console.log('[RPC] Foooly Play conectado ao Discord!');
  isReady = true;
  isConnecting = false;
  if (isRpcEnabled) {
    if (lastActivity) scheduleActivityUpdate(lastActivity.activity, lastActivity.fallbackAsset);
    else setDefaultActivity();
  }
});

rpc.on('disconnected', () => {
  isReady = false;
  isConnecting = false;
  lastSentHash = '';
});

function connectRPC() {
  if (isReady || isConnecting || !isRpcEnabled) return;
  isConnecting = true;

  rpc.login().catch((err) => {
    isConnecting = false;
    console.warn('[RPC] Discord não detectado:', err.message);
  });
}

module.exports = {
  connectRPC,
  setActivity,
  clearActivity,
  setPageActivity,
  setPauseActivity,
  setDetailsActivity,
  toggleRPC
};