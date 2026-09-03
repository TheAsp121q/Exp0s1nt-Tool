const PROXY_URL = "https://exp0sint-proxy.onrender.com";
const CLIENT_KEY = "xp0-cl13nt-s3cr3t-k3y-2024";

const keyGate = document.getElementById('keyGate');
const appView = document.getElementById('appView');
const gateForm = document.getElementById('gateForm');
const privateKeyInput = document.getElementById('privateKeyInput');
const gateBtn = document.getElementById('gateBtn');
const toggleKeyBtn = document.getElementById('toggleKeyBtn');
const eyeShow = document.getElementById('eyeShow');
const eyeHide = document.getElementById('eyeHide');
const gateMsg = document.getElementById('gateMsg');

const searchGroup = document.getElementById('searchGroup');
const searchInput = document.getElementById('searchInput');
const sendBtn = document.getElementById('sendBtn');
const limitGrp = document.getElementById('limitGroup');
const limitInput = document.getElementById('limitInput');
const langGrp = document.getElementById('langGroup');
const langInput = document.getElementById('langInput');
const tokenAlert = document.getElementById('tokenAlert');
const loadingArea = document.getElementById('loadingArea');
const resultsArea = document.getElementById('resultsArea');
const resultsLabel = document.getElementById('resultsLabel');
const resultsContent = document.getElementById('resultsContent');
const closeResults = document.getElementById('closeResults');
const dlBtn = document.getElementById('dlBtn');
const sidebarContent = document.getElementById('sidebarContent');
const welcomeUser = document.getElementById('welcomeUser');
const clearAllBtn = document.getElementById('clearAllBtn');
const logoutKeyBtn = document.getElementById('logoutKeyBtn');
const sidebar = document.getElementById('sidebar');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const bg = document.getElementById('bg');

let activeKey = '';
let currentData = null;
let particles = [];
let rotAngle = 0;

function sanitizeDisplay(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function sanitizeKey(raw) {
    return raw.trim().replace(/[^a-zA-Z0-9\-_]/g, '');
}

function updateGateState() {
    const v = sanitizeKey(privateKeyInput.value);
    gateBtn.classList.toggle('inactive', v.length < 8);
}

function setGateMsg(msg) {
    gateMsg.textContent = msg;
}

privateKeyInput.addEventListener('input', () => {
    updateGateState();
    setGateMsg('');
});

privateKeyInput.addEventListener('paste', () => {
    setTimeout(updateGateState, 0);
});

gateForm.addEventListener('submit', e => {
    e.preventDefault();
    attemptAccess();
});

toggleKeyBtn.addEventListener('mousedown', e => {
    e.preventDefault();
});

toggleKeyBtn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const show = privateKeyInput.type === 'password';
    privateKeyInput.type = show ? 'text' : 'password';
    eyeShow.classList.toggle('hidden', show);
    eyeHide.classList.toggle('hidden', !show);
    toggleKeyBtn.classList.toggle('active', show);
    toggleKeyBtn.setAttribute('aria-label', show ? 'Hide key' : 'Show key');
    privateKeyInput.focus();
});

async function attemptAccess() {
    const key = sanitizeKey(privateKeyInput.value);
    if (key.length < 8) {
        setGateMsg('Enter a valid private key (min 8 characters).');
        return;
    }

    gateBtn.classList.add('busy');
    gateBtn.textContent = 'Verifying...';
    setGateMsg('');

    try {
        const res = await fetch(`${PROXY_URL}/api/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Client-Key': CLIENT_KEY },
            body: JSON.stringify({ privateKey: key })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            activeKey = key;
            sessionStorage.setItem('pkey', key);
            sessionStorage.setItem('pname', data.name);
            bootApp(data.name);
        } else {
            setGateMsg(data.error || 'Access denied. Invalid key.');
            gateBtn.classList.remove('busy');
            gateBtn.textContent = 'Enter Terminal';
        }
    } catch (e) {
        setGateMsg('Connection failed. Service may be offline.');
        gateBtn.classList.remove('busy');
        gateBtn.textContent = 'Enter Terminal';
    }
}

function bootApp(name) {
    keyGate.classList.add('hidden');
    appView.classList.remove('hidden');
    welcomeUser.textContent = name;
    limitInput.value = '100';
    langInput.value = 'en';
    setupParticles();
    setupFocusGroups();
    setupSearch();
    setupSidebar();
    fetchHistory();
    requestAnimationFrame(animate);
}

function clampLimit() {
    let lim = parseInt(limitInput.value, 10);
    if (isNaN(lim) || lim < 100) lim = 100;
    if (lim > 500) lim = 500;
    limitInput.value = lim;
    return lim;
}

function clampLang() {
    let lng = langInput.value.trim().replace(/[^a-zA-Z]/g, '').toLowerCase();
    if (!lng) lng = 'en';
    langInput.value = lng;
    return lng;
}

function setupParticles() {
    for (let i = 0; i < 45; i++) {
        const p = document.createElement('div');
        p.className = Math.random() > 0.5 ? 'particle ring' : 'particle dot';
        const size = (Math.random() * 2.5 + 1) + 'px';
        p.style.cssText = `width:${size};height:${size};left:${Math.random()*100}%;top:${Math.random()*100}%;opacity:${Math.random()*.6+.2}`;
        p.dataset.speed = Math.random() * 0.035 + 0.008;
        bg.appendChild(p);
        particles.push(p);
    }
}

function animate() {
    rotAngle = (rotAngle + 0.35) % 360;
    for (const p of particles) {
        let y = parseFloat(p.style.top) + parseFloat(p.dataset.speed);
        if (y > 100) y = 0;
        p.style.top = y + '%';
    }
    const focused = document.querySelector('.input-group.focused');
    if (focused) {
        focused.style.background = `conic-gradient(from ${rotAngle}deg, rgba(255,255,255,0.8) 0deg, rgba(255,255,255,0.1) 90deg, rgba(255,255,255,0.8) 180deg, rgba(255,255,255,0.1) 270deg, rgba(255,255,255,0.8) 360deg)`;
    }
    requestAnimationFrame(animate);
}

function setupFocusGroups() {
    [{g:searchGroup,i:searchInput},{g:limitGrp,i:limitInput},{g:langGrp,i:langInput}].forEach(({g,i}) => {
        i.addEventListener('focus', () => g.classList.add('focused'));
        i.addEventListener('blur', () => { g.classList.remove('focused'); g.style.background = ''; });
    });
    limitInput.addEventListener('blur', clampLimit);
    limitInput.addEventListener('change', clampLimit);
    langInput.addEventListener('blur', clampLang);
    langInput.addEventListener('change', clampLang);
}

function setupSearch() {
    searchInput.addEventListener('input', () => {
        const v = searchInput.value.trim();
        sendBtn.disabled = v.length === 0;
        tokenAlert.classList.toggle('visible', v.length > 50);
    });
    sendBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !sendBtn.disabled) performSearch();
    });
    closeResults.addEventListener('click', () => resultsArea.classList.remove('visible'));
    dlBtn.addEventListener('click', downloadResults);
}

function setupSidebar() {
    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.add('open');
        sidebarOverlay.classList.remove('hidden');
    });
    sidebarOverlay.addEventListener('click', closeSidebar);
    clearAllBtn.addEventListener('click', clearAllConversations);
    logoutKeyBtn.addEventListener('click', () => {
        sessionStorage.removeItem('pkey');
        sessionStorage.removeItem('pname');
        activeKey = '';
        appView.classList.add('hidden');
        keyGate.classList.remove('hidden');
        privateKeyInput.value = '';
        gateBtn.classList.remove('busy');
        gateBtn.classList.add('inactive');
        gateBtn.textContent = 'Enter Terminal';
        privateKeyInput.type = 'password';
        eyeShow.classList.remove('hidden');
        eyeHide.classList.add('hidden');
        toggleKeyBtn.classList.remove('active');
        sidebarContent.innerHTML = '';
        particles.forEach(p => p.remove());
        particles = [];
    });
}

function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.add('hidden');
}

async function performSearch() {
    const q = searchInput.value.trim();
    if (!q || !activeKey) return;

    const lim = clampLimit();
    const lng = clampLang();

    loadingArea.classList.add('visible');
    resultsArea.classList.remove('visible');
    sendBtn.disabled = true;
    closeSidebar();

    try {
        const res = await fetch(`${PROXY_URL}/api/search`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Client-Key': CLIENT_KEY,
                'X-Private-Key': activeKey
            },
            body: JSON.stringify({ request: q, limit: lim, lang: lng })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || `Server error ${res.status}`);
        }

        currentData = data;
        resultsLabel.textContent = `Results — ${q}`;
        const pre = document.createElement('pre');
        pre.className = 'res-pre';
        pre.textContent = JSON.stringify(currentData, null, 2);
        resultsContent.innerHTML = '';
        resultsContent.appendChild(pre);
        resultsArea.classList.add('visible');
        fetchHistory();

    } catch (err) {
        currentData = null;
        resultsLabel.textContent = 'Error';
        resultsContent.innerHTML = `<div class="res-error">${sanitizeDisplay(err.message)}</div>`;
        resultsArea.classList.add('visible');
    } finally {
        loadingArea.classList.remove('visible');
        sendBtn.disabled = false;
    }
}


async function clearAllConversations() {
    if (!activeKey || !confirm('Delete all your conversations?')) return;
    try {
        const res = await fetch(`${PROXY_URL}/api/history`, {
            method: 'DELETE',
            headers: { 'X-Client-Key': CLIENT_KEY, 'X-Private-Key': activeKey }
        });
        if (res.ok) {
            sidebarContent.innerHTML = '<p style="color:var(--muted);font-size:.78rem;padding:10px 4px">No conversations yet.</p>';
        }
    } catch (e) {}
}

async function deleteConversation(id) {
    if (!activeKey) return;
    try {
        await fetch(`${PROXY_URL}/api/history/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { 'X-Client-Key': CLIENT_KEY, 'X-Private-Key': activeKey }
        });
        fetchHistory();
    } catch (e) {}
}

async function fetchHistory() {
    try {
        const res = await fetch(`${PROXY_URL}/api/history`, {
            headers: { 'X-Client-Key': CLIENT_KEY, 'X-Private-Key': activeKey }
        });
        if (!res.ok) return;
        const data = await res.json();
        renderSidebar(data);
    } catch (e) {}
}

function renderSidebar(items) {
    sidebarContent.innerHTML = '';
    if (!items || !items.length) {
        sidebarContent.innerHTML = '<p style="color:var(--muted);font-size:.78rem;padding:10px 4px">No conversations yet.</p>';
        return;
    }
    items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'history-row';

        const btn = document.createElement('button');
        btn.className = 'history-item';
        btn.innerHTML = `<div class="q">${sanitizeDisplay(item.query)}</div><div class="meta">${new Date(item.timestamp).toLocaleString()}</div>`;
        btn.onclick = () => {
            currentData = item.result;
            resultsLabel.textContent = `Results — ${sanitizeDisplay(item.query)}`;
            const pre = document.createElement('pre');
            pre.className = 'res-pre';
            pre.textContent = JSON.stringify(currentData, null, 2);
            resultsContent.innerHTML = '';
            resultsContent.appendChild(pre);
            resultsArea.classList.add('visible');
            closeSidebar();
        };

        const del = document.createElement('button');
        del.className = 'history-del';
        del.title = 'Delete';
        del.textContent = '×';
        del.onclick = e => {
            e.stopPropagation();
            deleteConversation(item.id);
        };

        row.appendChild(btn);
        row.appendChild(del);
        sidebarContent.appendChild(row);
    });
}

function downloadResults() {
    if (!currentData) return;
    const blob = new Blob([JSON.stringify(currentData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `exp0sint_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
}

const savedKey = sessionStorage.getItem('pkey');
const savedName = sessionStorage.getItem('pname');
if (savedKey && savedName) {
    fetch(`${PROXY_URL}/api/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Key': CLIENT_KEY },
        body: JSON.stringify({ privateKey: savedKey })
    }).then(r => r.json()).then(data => {
        if (data.success) {
            activeKey = savedKey;
            bootApp(data.name);
        } else {
            sessionStorage.removeItem('pkey');
            sessionStorage.removeItem('pname');
        }
    }).catch(() => {});
}
