const STORAGE_KEYS = {
    GROQ_KEY: 'gamematch_groq_api_key',
    RAWG_KEY: 'gamematch_rawg_api_key',
    THEME: 'gamematch_theme',
    LISTS: 'gamematch_user_lists',
    HISTORY: 'gamematch_history'
};

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'qwen/qwen3.8-27b';

const elements = {
    themeSelect: document.getElementById('themeSelect'),
    openHistoryModalBtn: document.getElementById('openHistoryModalBtn'),
    historyCountBadge: document.getElementById('historyCountBadge'),
    historyModal: document.getElementById('historyModal'),
    historyContent: document.getElementById('historyContent'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    openListsModalBtn: document.getElementById('openListsModalBtn'),
    listsCountBadge: document.getElementById('listsCountBadge'),
    listsModal: document.getElementById('listsModal'),
    addListGameForm: document.getElementById('addListGameForm'),
    manualGameInput: document.getElementById('manualGameInput'),
    manualCheckPlayed: document.getElementById('manualCheckPlayed'),
    manualCheckLiked: document.getElementById('manualCheckLiked'),
    manualCheckDisliked: document.getElementById('manualCheckDisliked'),
    manualCheckWishlist: document.getElementById('manualCheckWishlist'),
    countJaJoguei: document.getElementById('countJaJoguei'),
    countGostei: document.getElementById('countGostei'),
    countNaoGostei: document.getElementById('countNaoGostei'),
    countQueroJogar: document.getElementById('countQueroJogar'),
    listsContent: document.getElementById('listsContent'),
    gameDetailsModal: document.getElementById('gameDetailsModal'),
    detailModalTitle: document.getElementById('detailModalTitle'),
    detailModalBody: document.getElementById('detailModalBody'),
    openApiModalBtn: document.getElementById('openApiModalBtn'),
    apiStatusDot: document.getElementById('apiStatusDot'),
    apiKeyModal: document.getElementById('apiKeyModal'),
    groqKeyInput: document.getElementById('groqKeyInput'),
    rawgKeyInput: document.getElementById('rawgKeyInput'),
    saveApiKeyBtn: document.getElementById('saveApiKeyBtn'),
    clearApiKeyBtn: document.getElementById('clearApiKeyBtn'),
    errorAlert: document.getElementById('errorAlert'),
    errorMessage: document.getElementById('errorMessage'),
    formSection: document.getElementById('formSection'),
    profileForm: document.getElementById('profileForm'),
    submitBtn: document.getElementById('submitBtn'),
    loadingSection: document.getElementById('loadingSection'),
    loadingTitle: document.getElementById('loadingTitle'),
    loadingSubtitle: document.getElementById('loadingSubtitle'),
    step1: document.getElementById('step1'),
    step2: document.getElementById('step2'),
    step3: document.getElementById('step3'),
    resultsSection: document.getElementById('resultsSection'),
    resultsHeading: document.getElementById('resultsHeading'),
    profileSummaryText: document.getElementById('profileSummaryText'),
    gamesGrid: document.getElementById('gamesGrid'),
    copyResultsBtn: document.getElementById('copyResultsBtn'),
    rerollAllBtn: document.getElementById('rerollAllBtn'),
    retryBtn: document.getElementById('retryBtn'),
    toastContainer: document.getElementById('toastContainer')
};

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getSavedGroqKey() {
    return localStorage.getItem(STORAGE_KEYS.GROQ_KEY) || '';
}

function getSavedRawgKey() {
    return localStorage.getItem(STORAGE_KEYS.RAWG_KEY) || '';
}

function updateApiStatusIndicator() {
    const hasKey = Boolean(getSavedGroqKey());
    elements.apiStatusDot.classList.remove('status-success', 'status-warning');
    elements.apiStatusDot.classList.add(hasKey ? 'status-success' : 'status-warning');
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorAlert.classList.remove('hidden');
    elements.errorAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function hideError() {
    elements.errorAlert.classList.add('hidden');
}

function setLoadingStep(step) {
    elements.step2.classList.toggle('step-primary', step >= 2);
    elements.step3.classList.toggle('step-primary', step >= 3);

    if (step === 1) {
        elements.loadingTitle.textContent = 'Analisando seu perfil na Groq AI...';
        elements.loadingSubtitle.textContent = 'Cruzando sua idade, vibe, trilogias e descrição pessoal.';
    } else if (step === 2) {
        elements.loadingTitle.textContent = 'Buscando detalhes reais das obras...';
        elements.loadingSubtitle.textContent = 'Consultando capas, resumos e informações nas APIs públicas.';
    }
}

let activeListTab = 'jaJoguei';
let lastRenderedResults = [];
let lastProfile = null;
let sessionExcludedTitles = [];

function showToast(message, type = 'success') {
    const alertClass = type === 'error' ? 'alert-error' : 'alert-success';
    const toastEl = document.createElement('div');
    toastEl.className = `alert ${alertClass} shadow-lg text-sm`;
    toastEl.innerHTML = `<span>${escapeHtml(message)}</span>`;
    elements.toastContainer.appendChild(toastEl);
    setTimeout(() => toastEl.remove(), 3000);
}

function normalizeTitle(title) {
    return String(title || '').trim().toLowerCase();
}

function getUserLists() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.LISTS);
        if (!raw) return { jaJoguei: [], gostei: [], naoGostei: [], queroJogar: [] };
        const parsed = JSON.parse(raw);
        return {
            jaJoguei: Array.isArray(parsed.jaJoguei) ? parsed.jaJoguei : [],
            gostei: Array.isArray(parsed.gostei) ? parsed.gostei : [],
            naoGostei: Array.isArray(parsed.naoGostei) ? parsed.naoGostei : [],
            queroJogar: Array.isArray(parsed.queroJogar) ? parsed.queroJogar : []
        };
    } catch {
        return { jaJoguei: [], gostei: [], naoGostei: [], queroJogar: [] };
    }
}

function saveUserLists(lists) {
    localStorage.setItem(STORAGE_KEYS.LISTS, JSON.stringify(lists));
    updateListsIndicators();
}

function hasInList(list, title) {
    const norm = normalizeTitle(title);
    return list.some(item => normalizeTitle(item) === norm);
}

function addToList(list, title) {
    if (!hasInList(list, title)) {
        list.push(title.trim());
    }
}

function removeFromList(list, title) {
    const norm = normalizeTitle(title);
    return list.filter(item => normalizeTitle(item) !== norm);
}

function toggleGameInList(listName, title) {
    const lists = getUserLists();
    const exists = hasInList(lists[listName], title);

    if (exists) {
        lists[listName] = removeFromList(lists[listName], title);
    } else {
        addToList(lists[listName], title);
        // "Gostei" e "Não gostei" são excludentes entre si, mas "Já joguei" pode combinar com ambos
        if (listName === 'gostei') {
            lists.naoGostei = removeFromList(lists.naoGostei, title);
        } else if (listName === 'naoGostei') {
            lists.gostei = removeFromList(lists.gostei, title);
        }
    }

    saveUserLists(lists);
    renderListsModal();
    refreshCardsListButtons();
}

function updateListsIndicators() {
    const lists = getUserLists();
    const uniqueGames = new Set([
        ...lists.jaJoguei.map(normalizeTitle),
        ...lists.gostei.map(normalizeTitle),
        ...lists.naoGostei.map(normalizeTitle),
        ...lists.queroJogar.map(normalizeTitle)
    ]);

    elements.listsCountBadge.textContent = uniqueGames.size;
    elements.countJaJoguei.textContent = lists.jaJoguei.length;
    elements.countGostei.textContent = lists.gostei.length;
    elements.countNaoGostei.textContent = lists.naoGostei.length;
    elements.countQueroJogar.textContent = lists.queroJogar.length;
}

function renderListsModal() {
    const lists = getUserLists();
    const items = lists[activeListTab] || [];

    document.querySelectorAll('[data-list-tab]').forEach(tab => {
        tab.classList.toggle('tab-active', tab.dataset.listTab === activeListTab);
    });

    if (items.length === 0) {
        const emptyLabels = {
            jaJoguei: 'Nenhum jogo marcado como "Já joguei" ainda.',
            gostei: 'Nenhum jogo marcado como "Gostei" ainda.',
            naoGostei: 'Nenhum jogo marcado como "Não gostei" ainda.',
            queroJogar: 'Nenhum jogo salvo em "Quero jogar" ainda.'
        };
        elements.listsContent.innerHTML = `<div class="text-center py-6 text-sm opacity-60">${emptyLabels[activeListTab]}</div>`;
        return;
    }

    elements.listsContent.innerHTML = items.map(title => {
        const badges = [];
        if (activeListTab !== 'jaJoguei' && hasInList(lists.jaJoguei, title)) {
            badges.push('<span class="badge badge-info badge-xs">Já joguei</span>');
        }
        if (activeListTab !== 'gostei' && hasInList(lists.gostei, title)) {
            badges.push('<span class="badge badge-success badge-xs">Gostei</span>');
        }
        if (activeListTab !== 'naoGostei' && hasInList(lists.naoGostei, title)) {
            badges.push('<span class="badge badge-error badge-xs">Não gostei</span>');
        }
        if (activeListTab !== 'queroJogar' && hasInList(lists.queroJogar, title)) {
            badges.push('<span class="badge badge-warning badge-xs">Quero jogar</span>');
        }

        return `
            <div class="flex items-center justify-between gap-2 bg-base-200 px-3 py-2 rounded-box">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-medium text-sm">${escapeHtml(title)}</span>
                    ${badges.join('')}
                </div>
                <button type="button" data-remove-list="${activeListTab}" data-remove-title="${escapeHtml(title)}" class="btn btn-ghost btn-xs text-error" title="Remover desta lista">
                    ✕
                </button>
            </div>
        `;
    }).join('');
}

function getHistory() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveHistorySession(profile, summary, results) {
    const history = getHistory();
    const entry = {
        id: Date.now(),
        date: new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
        profile,
        summary,
        results
    };
    const updated = [entry, ...history].slice(0, 5);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
    updateHistoryBadge();
}

function updateHistoryBadge() {
    elements.historyCountBadge.textContent = getHistory().length;
}

function renderHistoryModal() {
    const history = getHistory();
    if (history.length === 0) {
        elements.historyContent.innerHTML = '<div class="text-center py-6 text-sm opacity-60">Nenhuma recomendação salva no histórico ainda.</div>';
        return;
    }

    elements.historyContent.innerHTML = history.map(entry => {
        const titles = entry.results.map(r => r.rec.titulo).join(' • ');
        return `
            <div class="card bg-base-200 p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <p class="font-bold text-sm">${escapeHtml(entry.profile.nome)} (${escapeHtml(entry.profile.idade)} anos)</p>
                        <p class="text-xs opacity-65">${escapeHtml(entry.date)}</p>
                    </div>
                    <button type="button" data-load-history="${entry.id}" class="btn btn-xs btn-primary">
                        Carregar
                    </button>
                </div>
                <p class="text-xs opacity-85">${escapeHtml(titles)}</p>
            </div>
        `;
    }).join('');
}

function initConfig() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        elements.themeSelect.value = savedTheme;
    }

    elements.groqKeyInput.value = getSavedGroqKey();
    elements.rawgKeyInput.value = getSavedRawgKey();
    updateApiStatusIndicator();
    updateListsIndicators();
    updateHistoryBadge();
}

function collectProfile() {
    const formData = new FormData(elements.profileForm);
    const vibes = formData.getAll('vibe');
    const plataformas = formData.getAll('plataformas');
    return {
        nome: formData.get('nome')?.trim() || '',
        idade: Number(formData.get('idade')),
        vibe: vibes.length > 0 ? vibes.join(', ') : 'Aberto a qualquer vibe',
        generos: formData.getAll('generos'),
        plataformas,
        tempo: formData.get('tempo') || '',
        trilogia: formData.get('trilogia') || '',
        bio: formData.get('bio')?.trim() || ''
    };
}

async function callGroqRecommend(profile, apiKey, { count = 3, excludeTitles = [] } = {}) {
    const lists = getUserLists();
    const playedOnly = lists.jaJoguei.filter(t => !hasInList(lists.gostei, t) && !hasInList(lists.naoGostei, t));
    const forbidden = [...new Set([...lists.naoGostei, ...excludeTitles])];

    const systemPrompt = `Você é um curador especialista em videogames. Sua missão é recomendar EXATAMENTE ${count} ${count === 1 ? 'jogo' : 'jogos'} altamente compatíveis com o perfil do usuário.

Regras obrigatórias:
1. Respeite rigorosamente a faixa etária (idade: ${profile.idade} anos). Nunca recomende jogos +18 para menores de 18 anos, nem jogos +16 para menores de 16 anos.
2. Analise todos os sinais: momento/vibe atual, gêneros preferidos, plataformas disponíveis, tempo livre por sessão, trilogia/franquia de referência e principalmente o texto livre sobre a pessoa.
3. PLATAFORMAS: Se o usuário informou plataformas (${profile.plataformas?.length ? profile.plataformas.join(', ') : 'qualquer'}), recomende apenas jogos disponíveis nelas.
4. PROIBIÇÃO ABSOLUTA: NUNCA recomende jogos que estejam na lista de excluídos/Não gostei.
5. Jogos marcados como "Gostei" (mesmo que também estejam em "Já joguei") PODEM ser recomendados novamente se não estiverem na lista de excluídos da sessão, e servem como referência positiva do gosto do usuário.
6. Jogos marcados apenas em "Já joguei" (sem "Gostei") devem ser evitados em favor de novidades.
7. Escolha ${count === 1 ? '1 jogo real e conhecido' : `${count} jogos reais, conhecidos e variados entre si`}.
8. Responda EXCLUSIVAMENTE em JSON válido, em português (PT-BR), seguindo exatamente esta estrutura:
{
  "perfilResumo": "Resumo empático de 1 a 2 frases mostrando que você entendeu o momento e gosto da pessoa.",
  "recomendacoes": [
    {
      "titulo": "Nome oficial do jogo",
      "tituloBusca": "Official English title for API search",
      "matchPercent": 96,
      "destaque": "Melhor Match",
      "generos": ["RPG", "Aventura"],
      "plataformas": ["PC", "PS5", "Xbox"],
      "motivoPersonalizado": "Explicação clara e pessoal conectando o jogo ao perfil, trilogia e texto da pessoa.",
      "tempoMedio": "Ex: 15-25 horas ou Partidas de 20 min",
      "classificacao": "Ex: Livre, +10, +12, +14, +16 ou +18"
    }
  ]
}
${count === 3 ? 'Use os destaques: "Melhor Match", "Ótima Escolha" e "Surpresa para Você" respectivamente nos 3 itens.' : 'Use o destaque: "Nova Escolha".'}`;

    const userPrompt = `Perfil do usuário:
- Nome: ${profile.nome}
- Idade: ${profile.idade} anos
- Momento/Vibe atual: ${profile.vibe || 'Não informado'}
- Gêneros preferidos: ${(profile.generos && profile.generos.length > 0) ? profile.generos.join(', ') : 'Aberto a sugestões'}
- Plataformas disponíveis: ${(profile.plataformas && profile.plataformas.length > 0) ? profile.plataformas.join(', ') : 'Qualquer plataforma'}
- Tempo livre por sessão: ${profile.tempo || 'Equilibrado'}
- Trilogia ou franquia favorita: ${profile.trilogia || 'Nenhuma específica / Quer novidade'}
- Breve texto sobre a pessoa: "${profile.bio || 'Sem descrição adicional'}"
- Lista PROIBIDO recomendar (Não gostei + já exibidos): ${forbidden.length > 0 ? forbidden.join(', ') : 'Nenhum'}
- Lista GOSTEI (pode recomendar, inclusive se já jogou): ${lists.gostei.length > 0 ? lists.gostei.join(', ') : 'Nenhum'}
- Lista JÁ JOGUEI (sem avaliação): ${playedOnly.length > 0 ? playedOnly.join(', ') : 'Nenhum'}`;

    const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: GROQ_MODEL,
            temperature: 0.6,
            max_completion_tokens: 2048,
            top_p: 0.95,
            reasoning_effort: 'default',
            response_format: { type: 'json_object' },
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ]
        })
    });

    const rawText = await response.text();
    if (!response.ok) {
        let detail = '';
        try {
            const errJson = JSON.parse(rawText);
            detail = errJson?.error?.message || '';
        } catch {
            detail = rawText;
        }
        throw new Error(`Erro na Groq API (${response.status}): ${detail || 'verifique sua chave e tente novamente.'}`);
    }

    const groqData = JSON.parse(rawText);
    const rawContent = groqData?.choices?.[0]?.message?.content;
    if (!rawContent) {
        throw new Error('A Groq API retornou uma resposta vazia.');
    }

    // Remove possíveis blocos <think>...</think> ou cercas markdown antes do JSON
    const cleanedContent = rawContent
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();

    return JSON.parse(cleanedContent);
}

async function fetchFromRawg(title, rawgKey) {
    if (!rawgKey) return null;
    try {
        const searchUrl = `https://api.rawg.io/api/games?search=${encodeURIComponent(title)}&page_size=1&key=${encodeURIComponent(rawgKey)}`;
        const res = await fetch(searchUrl);
        if (!res.ok) return null;
        const data = await res.json();
        const game = data?.results?.[0];
        if (!game) return null;

        return {
            source: 'RAWG',
            title: game.name,
            image: game.background_image || null,
            description: null,
            genres: (game.genres || []).map(g => g.name),
            platforms: (game.parent_platforms || []).map(p => p.platform.name),
            metacritic: game.metacritic || null,
            releaseDate: game.released || null,
            url: `https://rawg.io/games/${game.slug}`
        };
    } catch {
        return null;
    }
}

async function fetchFromWikipedia(title) {
    const cleanTitle = title.trim().replace(/\s+/g, '_');
    const endpoints = [
        { lang: 'Wikipedia PT', url: `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}?origin=*` },
        { lang: 'Wikipedia EN', url: `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}?origin=*` }
    ];

    for (const item of endpoints) {
        try {
            const res = await fetch(item.url);
            if (!res.ok) continue;
            const data = await res.json();
            if (data.type === 'disambiguation' || !data.extract) continue;

            return {
                source: item.lang,
                title: data.title,
                image: data.thumbnail?.source || data.originalimage?.source || null,
                description: data.extract.slice(0, 300) + (data.extract.length > 300 ? '...' : ''),
                fullDescription: data.extract,
                genres: [],
                platforms: [],
                metacritic: null,
                releaseDate: null,
                url: data.content_urls?.desktop?.page || null
            };
        } catch {
            // Tenta próximo idioma
        }
    }
    return null;
}

async function fetchGameDetails(rec, rawgKey) {
    const searchTitle = rec.tituloBusca || rec.titulo;
    const [rawgData, wikiData] = await Promise.all([
        fetchFromRawg(searchTitle, rawgKey),
        fetchFromWikipedia(searchTitle)
    ]);

    if (rawgData) {
        return {
            ...rawgData,
            description: wikiData?.description || rawgData.description,
            url: rawgData.url || wikiData?.url
        };
    }

    if (wikiData) {
        return wikiData;
    }

    return null;
}

function renderListActionsHtml(title) {
    const lists = getUserLists();
    const isPlayed = hasInList(lists.jaJoguei, title);
    const isLiked = hasInList(lists.gostei, title);
    const isDisliked = hasInList(lists.naoGostei, title);
    const isWishlist = hasInList(lists.queroJogar, title);

    return `
        <div class="grid grid-cols-2 gap-1.5 pt-2">
            <button type="button" data-toggle-list="jaJoguei" data-game-title="${escapeHtml(title)}" class="btn btn-xs ${isPlayed ? 'btn-info' : 'btn-outline'}">
                🎮 Já joguei
            </button>
            <button type="button" data-toggle-list="queroJogar" data-game-title="${escapeHtml(title)}" class="btn btn-xs ${isWishlist ? 'btn-warning' : 'btn-outline'}">
                🔖 Quero jogar
            </button>
            <button type="button" data-toggle-list="gostei" data-game-title="${escapeHtml(title)}" class="btn btn-xs ${isLiked ? 'btn-success' : 'btn-outline'}">
                👍 Gostei
            </button>
            <button type="button" data-toggle-list="naoGostei" data-game-title="${escapeHtml(title)}" class="btn btn-xs ${isDisliked ? 'btn-error' : 'btn-outline'}">
                👎 Não gostei
            </button>
        </div>
    `;
}

function refreshCardsListButtons() {
    if (lastRenderedResults.length === 0) return;
    elements.gamesGrid.innerHTML = lastRenderedResults
        .map(({ rec, details }, idx) => renderGameCard(rec, details, idx))
        .join('');
}

function renderGameCard(rec, details, index) {
    const badgeClasses = ['badge-primary', 'badge-secondary', 'badge-accent'];
    const badgeClass = badgeClasses[index] || 'badge-primary';
    const delayMs = index * 110;
    const lists = getUserLists();
    const isLikedAndPlayed = hasInList(lists.jaJoguei, rec.titulo) && hasInList(lists.gostei, rec.titulo);

    const imageHtml = details?.image
        ? `<img src="${escapeHtml(details.image)}" alt="Capa de ${escapeHtml(rec.titulo)}" class="w-full h-48 object-cover" loading="lazy" />`
        : `<div class="w-full h-48 bg-gradient-to-br from-primary/30 via-base-300 to-secondary/30 flex items-center justify-center text-4xl">🎮</div>`;

    const genres = (details?.genres?.length ? details.genres : (rec.generos || [])).slice(0, 3);
    const platforms = (details?.platforms?.length ? details.platforms : (rec.plataformas || [])).slice(0, 3);
    const description = details?.description || 'Resumo detalhado não encontrado na Wikipedia; confira o motivo da recomendação abaixo.';

    return `
        <article class="card bg-base-200 shadow-xl overflow-hidden flex flex-col game-card-enter" style="animation-delay: ${delayMs}ms">
            <figure class="relative">
                ${imageHtml}
                <div class="absolute top-3 left-3 badge ${badgeClass} font-semibold shadow">
                    #${index + 1} ${escapeHtml(rec.destaque || 'Recomendado')}
                </div>
                ${rec.matchPercent ? `
                    <div class="absolute top-3 right-3 badge badge-neutral font-bold shadow">
                        ${escapeHtml(rec.matchPercent)}% Match
                    </div>
                ` : ''}
            </figure>

            <div class="card-body flex-1 flex flex-col justify-between gap-4 p-5">
                <div class="space-y-3">
                    <div>
                        <h3 class="card-title text-xl leading-snug">${escapeHtml(rec.titulo)}</h3>
                        <div class="flex flex-wrap gap-1.5 mt-2">
                            ${isLikedAndPlayed ? `<span class="badge badge-success badge-xs">👍 Já jogou e gostou</span>` : ''}
                            ${rec.classificacao ? `<span class="badge badge-outline badge-xs">${escapeHtml(rec.classificacao)}</span>` : ''}
                            ${rec.tempoMedio ? `<span class="badge badge-outline badge-xs">⏱️ ${escapeHtml(rec.tempoMedio)}</span>` : ''}
                            ${details?.metacritic ? `<span class="badge badge-success badge-xs font-semibold">Metacritic ${escapeHtml(details.metacritic)}</span>` : ''}
                            ${details?.releaseDate ? `<span class="badge badge-info badge-xs">${escapeHtml(details.releaseDate)}</span>` : ''}
                        </div>
                    </div>

                    ${genres.length > 0 ? `
                        <div class="flex flex-wrap gap-1">
                            ${genres.map(g => `<span class="badge badge-soft badge-primary badge-xs">${escapeHtml(g)}</span>`).join('')}
                        </div>
                    ` : ''}

                    <p class="text-sm opacity-80 leading-relaxed">${escapeHtml(description)}</p>

                    <div class="bg-base-100 rounded-box p-3 border-l-4 border-primary space-y-1">
                        <p class="text-xs font-bold uppercase tracking-wide text-primary">Por que combina com você</p>
                        <p class="text-sm">${escapeHtml(rec.motivoPersonalizado)}</p>
                    </div>
                </div>

                <div class="space-y-2">
                    ${renderListActionsHtml(rec.titulo)}
                    <div class="pt-2 border-t border-base-300 flex items-center justify-between gap-2 text-xs">
                        <div class="opacity-70 truncate">
                            ${platforms.length > 0 ? escapeHtml(platforms.join(' • ')) : `Fonte: ${escapeHtml(details?.source || 'Groq AI')}`}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" data-reroll-index="${index}" class="btn btn-xs btn-ghost text-secondary" title="Trocar apenas este jogo">
                                🔄 Trocar
                            </button>
                            <button type="button" data-details-index="${index}" class="btn btn-xs btn-outline btn-primary">
                                🔎 Detalhes
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    `;
}

async function runRecommendationFlow(profile, { excludeTitles = [] } = {}) {
    hideError();
    const groqApiKey = getSavedGroqKey();
    const rawgApiKey = getSavedRawgKey();

    if (!groqApiKey) {
        showError('Configure sua Groq API Key clicando no botão "API Key" no topo da página.');
        elements.apiKeyModal.showModal();
        return;
    }

    lastProfile = profile;
    elements.formSection.classList.add('hidden');
    elements.resultsSection.classList.add('hidden');
    elements.loadingSection.classList.remove('hidden');
    setLoadingStep(1);

    try {
        const recData = await callGroqRecommend(profile, groqApiKey, { count: 3, excludeTitles });
        const lists = getUserLists();
        const rawRecommendations = Array.isArray(recData.recomendacoes) ? recData.recomendacoes : [];
        const recommendations = rawRecommendations
            .filter(rec => !hasInList(lists.naoGostei, rec.titulo))
            .slice(0, 3);

        if (recommendations.length === 0) {
            throw new Error('A IA não retornou recomendações válidas fora da sua lista de "Não gostei". Tente novamente.');
        }

        setLoadingStep(2);

        const detailsList = await Promise.all(
            recommendations.map(rec => fetchGameDetails(rec, rawgApiKey))
        );

        setLoadingStep(3);

        lastRenderedResults = recommendations.map((rec, idx) => ({
            rec,
            details: detailsList[idx]
        }));
        sessionExcludedTitles = [...new Set([
            ...excludeTitles,
            ...recommendations.map(r => r.titulo)
        ])];

        elements.resultsHeading.textContent = `${profile.nome}, aqui estão seus 3 jogos ideais`;
        elements.profileSummaryText.textContent = recData.perfilResumo || '';
        refreshCardsListButtons();
        saveHistorySession(profile, recData.perfilResumo || '', lastRenderedResults);

        elements.loadingSection.classList.add('hidden');
        elements.resultsSection.classList.remove('hidden');
        elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
        elements.loadingSection.classList.add('hidden');
        elements.formSection.classList.remove('hidden');
        showError(err.message || 'Erro inesperado ao gerar recomendações.');
    }
}

async function handleFormSubmit(event) {
    event.preventDefault();
    const profile = collectProfile();
    sessionExcludedTitles = [];
    await runRecommendationFlow(profile);
}

async function rerollSingleGame(index) {
    if (!lastProfile || !lastRenderedResults[index]) return;
    const groqApiKey = getSavedGroqKey();
    const rawgApiKey = getSavedRawgKey();
    if (!groqApiKey) return;

    const card = elements.gamesGrid.children[index];
    const rerollBtn = card?.querySelector(`[data-reroll-index="${index}"]`);
    if (rerollBtn) {
        rerollBtn.disabled = true;
        rerollBtn.innerHTML = '<span class="loading loading-spinner loading-xs"></span>';
    }

    try {
        const currentTitles = lastRenderedResults.map(item => item.rec.titulo);
        const excludeTitles = [...new Set([...sessionExcludedTitles, ...currentTitles])];
        const recData = await callGroqRecommend(lastProfile, groqApiKey, { count: 1, excludeTitles });
        const lists = getUserLists();
        const candidate = (recData.recomendacoes || []).find(r => !hasInList(lists.naoGostei, r.titulo));

        if (!candidate) {
            showToast('Não encontrei um substituto válido desta vez. Tente novamente!', 'error');
            refreshCardsListButtons();
            return;
        }

        const details = await fetchGameDetails(candidate, rawgApiKey);
        lastRenderedResults[index] = { rec: candidate, details };
        sessionExcludedTitles.push(candidate.titulo);
        refreshCardsListButtons();
        showToast(`Jogo #${index + 1} trocado para ${candidate.titulo}!`);
    } catch (err) {
        showToast(err.message || 'Erro ao trocar jogo.', 'error');
        refreshCardsListButtons();
    }
}

function openGameDetailsModal(index) {
    const item = lastRenderedResults[index];
    if (!item) return;
    const { rec, details } = item;

    const genres = details?.genres?.length ? details.genres : (rec.generos || []);
    const platforms = details?.platforms?.length ? details.platforms : (rec.plataformas || []);
    const fullText = details?.fullDescription || details?.description || 'Resumo detalhado indisponível na API pública.';
    const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${rec.titulo} trailer gameplay`)}`;
    const steamSearchUrl = `https://store.steampowered.com/search/?term=${encodeURIComponent(rec.tituloBusca || rec.titulo)}`;

    elements.detailModalTitle.textContent = rec.titulo;
    elements.detailModalBody.innerHTML = `
        ${details?.image ? `<img src="${escapeHtml(details.image)}" alt="${escapeHtml(rec.titulo)}" class="w-full max-h-64 object-cover rounded-box shadow" />` : ''}
        <div class="flex flex-wrap gap-2">
            ${rec.classificacao ? `<span class="badge badge-outline">${escapeHtml(rec.classificacao)}</span>` : ''}
            ${rec.tempoMedio ? `<span class="badge badge-outline">⏱️ ${escapeHtml(rec.tempoMedio)}</span>` : ''}
            ${details?.metacritic ? `<span class="badge badge-success">Metacritic ${escapeHtml(details.metacritic)}</span>` : ''}
            ${details?.releaseDate ? `<span class="badge badge-info">Lançamento: ${escapeHtml(details.releaseDate)}</span>` : ''}
            ${genres.map(g => `<span class="badge badge-soft badge-primary">${escapeHtml(g)}</span>`).join('')}
        </div>
        ${platforms.length > 0 ? `<p class="text-xs opacity-75"><strong>Plataformas:</strong> ${escapeHtml(platforms.join(', '))}</p>` : ''}
        <p class="text-sm leading-relaxed opacity-90">${escapeHtml(fullText)}</p>
        <div class="bg-base-200 rounded-box p-3 border-l-4 border-primary space-y-1">
            <p class="text-xs font-bold uppercase text-primary">Motivo da recomendação</p>
            <p class="text-sm">${escapeHtml(rec.motivoPersonalizado)}</p>
        </div>
        <div class="flex flex-wrap gap-2 pt-2">
            <a href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-error btn-outline">
                ▶ Ver Trailer no YouTube ↗
            </a>
            <a href="${escapeHtml(steamSearchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-info btn-outline">
                🛒 Buscar na Steam ↗
            </a>
            ${details?.url ? `
                <a href="${escapeHtml(details.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary btn-outline">
                    📖 Página da Obra (${escapeHtml(details.source)}) ↗
                </a>
            ` : ''}
        </div>
    `;
    elements.gameDetailsModal.showModal();
}

async function copyResultsToClipboard() {
    if (lastRenderedResults.length === 0) return;
    const lines = [
        `🎮 GameMatch AI — Recomendações para ${lastProfile?.nome || 'Você'}`,
        elements.profileSummaryText.textContent ? `✨ ${elements.profileSummaryText.textContent}` : '',
        ''
    ];

    lastRenderedResults.forEach(({ rec }, idx) => {
        lines.push(`#${idx + 1} ${rec.titulo} (${rec.matchPercent || 95}% Match)`);
        lines.push(`   ↳ ${rec.motivoPersonalizado}`);
    });

    try {
        await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'));
        showToast('Resumo copiado para a área de transferência!');
    } catch {
        showToast('Não foi possível copiar automaticamente.', 'error');
    }
}

// Eventos de UI
elements.themeSelect.addEventListener('change', (e) => {
    const theme = e.target.value;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
});

elements.openApiModalBtn.addEventListener('click', () => {
    elements.groqKeyInput.value = getSavedGroqKey();
    elements.rawgKeyInput.value = getSavedRawgKey();
    elements.apiKeyModal.showModal();
});

elements.saveApiKeyBtn.addEventListener('click', () => {
    const groqKey = elements.groqKeyInput.value.trim();
    const rawgKey = elements.rawgKeyInput.value.trim();

    if (groqKey) {
        localStorage.setItem(STORAGE_KEYS.GROQ_KEY, groqKey);
    } else {
        localStorage.removeItem(STORAGE_KEYS.GROQ_KEY);
    }

    if (rawgKey) {
        localStorage.setItem(STORAGE_KEYS.RAWG_KEY, rawgKey);
    } else {
        localStorage.removeItem(STORAGE_KEYS.RAWG_KEY);
    }

    updateApiStatusIndicator();
    elements.apiKeyModal.close();
});

elements.clearApiKeyBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEYS.GROQ_KEY);
    localStorage.removeItem(STORAGE_KEYS.RAWG_KEY);
    elements.groqKeyInput.value = '';
    elements.rawgKeyInput.value = '';
    updateApiStatusIndicator();
});

elements.retryBtn.addEventListener('click', () => {
    elements.resultsSection.classList.add('hidden');
    elements.formSection.classList.remove('hidden');
    elements.formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

elements.profileForm.addEventListener('submit', handleFormSubmit);

// Eventos das Listas (Já joguei, Gostei, Não gostei)
elements.openListsModalBtn.addEventListener('click', () => {
    renderListsModal();
    elements.listsModal.showModal();
});

document.querySelectorAll('[data-list-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
        activeListTab = tab.dataset.listTab;
        renderListsModal();
    });
});

elements.manualCheckLiked.addEventListener('change', () => {
    if (elements.manualCheckLiked.checked) {
        elements.manualCheckDisliked.checked = false;
    }
});

elements.manualCheckDisliked.addEventListener('change', () => {
    if (elements.manualCheckDisliked.checked) {
        elements.manualCheckLiked.checked = false;
    }
});

elements.addListGameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = elements.manualGameInput.value.trim();
    if (!title) return;

    const lists = getUserLists();
    if (elements.manualCheckPlayed.checked) addToList(lists.jaJoguei, title);
    if (elements.manualCheckLiked.checked) {
        addToList(lists.gostei, title);
        lists.naoGostei = removeFromList(lists.naoGostei, title);
    }
    if (elements.manualCheckDisliked.checked) {
        addToList(lists.naoGostei, title);
        lists.gostei = removeFromList(lists.gostei, title);
    }
    if (elements.manualCheckWishlist.checked) {
        addToList(lists.queroJogar, title);
    }

    saveUserLists(lists);
    elements.manualGameInput.value = '';
    renderListsModal();
    refreshCardsListButtons();
});

elements.listsContent.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-list]');
    if (!btn) return;
    const listName = btn.dataset.removeList;
    const title = btn.dataset.removeTitle;
    const lists = getUserLists();
    lists[listName] = removeFromList(lists[listName], title);
    saveUserLists(lists);
    renderListsModal();
    refreshCardsListButtons();
});

elements.gamesGrid.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-list]');
    if (toggleBtn) {
        toggleGameInList(toggleBtn.dataset.toggleList, toggleBtn.dataset.gameTitle);
        return;
    }

    const rerollBtn = e.target.closest('[data-reroll-index]');
    if (rerollBtn) {
        rerollSingleGame(Number(rerollBtn.dataset.rerollIndex));
        return;
    }

    const detailsBtn = e.target.closest('[data-details-index]');
    if (detailsBtn) {
        openGameDetailsModal(Number(detailsBtn.dataset.detailsIndex));
    }
});

elements.copyResultsBtn.addEventListener('click', copyResultsToClipboard);

elements.rerollAllBtn.addEventListener('click', async () => {
    if (!lastProfile) return;
    await runRecommendationFlow(lastProfile, { excludeTitles: sessionExcludedTitles });
});

elements.openHistoryModalBtn.addEventListener('click', () => {
    renderHistoryModal();
    elements.historyModal.showModal();
});

elements.clearHistoryBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
    updateHistoryBadge();
    renderHistoryModal();
    showToast('Histórico limpo!');
});

elements.historyContent.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-load-history]');
    if (!btn) return;
    const id = Number(btn.dataset.loadHistory);
    const entry = getHistory().find(item => item.id === id);
    if (!entry) return;

    lastProfile = entry.profile;
    lastRenderedResults = entry.results;
    sessionExcludedTitles = entry.results.map(r => r.rec.titulo);

    elements.resultsHeading.textContent = `${entry.profile.nome}, recomendações de ${entry.date}`;
    elements.profileSummaryText.textContent = entry.summary || '';
    refreshCardsListButtons();

    elements.formSection.classList.add('hidden');
    elements.resultsSection.classList.remove('hidden');
    elements.historyModal.close();
});

// Destaque visual e contador para grupos de múltipla escolha (vibes, gêneros e plataformas)
function bindMultiChoiceGroup(inputName, optionSelector, badgeId, singularWord, pluralWord) {
    const checkboxes = document.querySelectorAll(`input[name="${inputName}"]`);
    const badge = document.getElementById(badgeId);

    function syncUI() {
        let count = 0;
        checkboxes.forEach(cb => {
            const label = cb.closest(optionSelector);
            if (cb.checked) count++;
            if (label) {
                label.classList.toggle('btn-primary', cb.checked);
                label.classList.toggle('btn-outline', !cb.checked);
            }
        });

        if (badge) {
            if (count > 0) {
                badge.textContent = count === 1 ? `1 ${singularWord}` : `${count} ${pluralWord}`;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    }

    checkboxes.forEach(cb => cb.addEventListener('change', syncUI));
    syncUI();
}

bindMultiChoiceGroup('vibe', '.vibe-option', 'selectedVibesCount', 'selecionada', 'selecionadas');
bindMultiChoiceGroup('generos', '.genre-option', 'selectedGenresCount', 'selecionado', 'selecionados');
bindMultiChoiceGroup('plataformas', '.platform-option', 'selectedPlatformsCount', 'selecionada', 'selecionadas');

initConfig();
