/* Copyright (c) 2026 MistraelSL. All rights reserved. See LICENSE. */
import { openHistory } from './history.js';

const labels = {
    chats: ['Чаты', 'Chats'], manager: ['Управление чатами', 'Manage chats'],
    find: ['Поиск в загруженных сообщениях', 'Search loaded messages'],
    prev: ['Назад', 'Previous'], next: ['Вперёд', 'Next'], done: ['Закрыть список', 'Close sidebar'],
    create: ['Новый чат', 'New chat'], close: ['Закрыть чат', 'Close chat'],
    rename: ['Переименовать', 'Rename'], remove: ['Удалить чат', 'Delete chat'],
    profiles: ['Профиль подключения', 'Connection profile'], filter: ['Найти чат', 'Find chat'],
    archive: ['Архив', 'Archive'], loading: ['Загрузка…', 'Loading…'],
    empty: ['Нет чатов', 'No chats'], failed: ['Не удалось выполнить действие', 'Action unavailable'],
    none: ['Чат не выбран', 'No chat selected'], placeholder: ['Поиск…','Search…'],
    online: ['Подключено','Connected'], offline: ['Нет подключения','Offline'],
    unavailable: ['Нет доступных профилей','No profiles available'],
    wait: ['Дождись завершения генерации','Wait for the current generation to finish'],
    confirm: ['Удалить текущий чат без возможности восстановления?', 'Permanently delete the current chat?'],
};
function messageSearch(chat, get) {
    const input = get('query');
    const key = 'mistraelsl-match';
    let hits = [], index = -1, timer;
    function reset() {
        clearTimeout(timer);
        hits = [];
        index = -1;
        get('count').textContent = '';
        CSS.highlights?.delete(key);
    }
    function step(direction) {
        if (!hits.length) return;
        index = (index + direction + hits.length) % hits.length;
        const hit = hits[index];
        if (!chat.contains(hit.startContainer)) return scan();
        get('count').textContent = (index + 1) + '/' + hits.length;
        if (CSS.highlights && window.Highlight) CSS.highlights.set(key, new Highlight(hit));
        const viewport = chat.getBoundingClientRect();
        const rect = hit.getBoundingClientRect();
        chat.scrollTop += rect.top - viewport.top - (viewport.height - rect.height) / 2;
    }
    function scan() {
        reset();
        const query = input.value.trim();
        if (!query) return;
        const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
        // Map offsets back to text nodes, including matches across inline Markdown.
        for (const body of chat.querySelectorAll('.mes_text')) {
            if (!body.getClientRects().length) continue;
            const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
            const nodes = [];
            let text = '';
            while (walker.nextNode()) {
                const node = walker.currentNode;
                if (!node.length || node.parentElement.closest('script,style,textarea,button,[hidden]')) continue;
                nodes.push({ node, start:text.length });
                text += node.data;
            }
            let cursor = 0;
            for (const match of text.matchAll(pattern)) {
                const end = match.index + match[0].length;
                while (nodes[cursor + 1]?.start <= match.index) cursor++;
                const range = new Range();
                range.setStart(nodes[cursor].node, match.index - nodes[cursor].start);
                while (nodes[cursor + 1]?.start < end) cursor++;
                range.setEnd(nodes[cursor].node, end - nodes[cursor].start);
                hits.push(range);
            }
        }
        if (hits.length) step(1);
        else get('count').textContent = '0/0';
    }
    function schedule() {
        reset();
        timer = setTimeout(scan, 160);
    }
    const observer = new MutationObserver(schedule);
    function update() {
        observer.disconnect();
        const active = Boolean(input.value.trim());
        get('navigation').hidden = !active;
        if (!active) return reset();
        observer.observe(chat,{childList:true,subtree:true,characterData:true});
        schedule();
    }
    function clear() {
        input.value = '';
        update();
    }
    input.oninput = update;
    input.onkeydown = event => {
        if (event.key === 'Escape') { clear(); input.blur(); return; }
        if (event.key !== 'Enter' || event.isComposing) return;
        event.preventDefault();
        if (hits.length) step(event.shiftKey ? -1 : 1);
        else scan();
    };
    get('prev').onclick = () => step(-1);
    get('next').onclick = () => step(1);
    return clear;
}


const iconButtons = {
    chats:['ToggleSidebar','box-archive'], profiles:['ToggleConnectionProfiles','plug'],
    manager:['ChatManager','address-book'], create:['NewChat','comments'],
    rename:['RenameChat','edit'], remove:['DeleteChat','trash'], close:['CloseChat','times'],
};

// The only theme inputs are palette colors. Keep layout and icons inside the shadow root.
const toolbarStyles = `
:host {
    all:initial!important;
    display:block!important;
    position:relative!important;
    box-sizing:border-box!important;
    flex:0 0 auto!important;
    width:100%!important;
    min-width:0!important;
    height:auto!important;
    z-index:100!important;
    pointer-events:auto!important;
    font:14px/1.35 system-ui,sans-serif!important;
    color:var(--SmartThemeBodyColor,#e8e8e8)!important;
    color-scheme:normal!important;
    --line:var(--SmartThemeBorderColor,#ffffff36)!important;
    --fill:var(--SmartThemeBlurTintColor,#202127ed)!important;
    --accent:var(--SmartThemeQuoteColor,#9fbdfa)!important;
}
:host::before,:host::after,[hidden]{display:none!important;content:none!important}
*{box-sizing:border-box}
#msCcpBar,#msCcpProfiles {
    display:flex;align-items:center;width:100%;gap:3px;
    background:var(--fill);border:1px solid var(--line);backdrop-filter:blur(12px);
}
#msCcpBar {
    position:relative;z-index:1;min-height:40px;padding:2px 6px;
    flex-wrap:wrap;border-radius:10px 10px 0 0;container-type:inline-size;
}
:host([data-moving]) #msCcpBar {padding-right:32px}
button,input,select {
    margin:0;padding:0 4px;min-width:0;height:34px;
    font:inherit;color:inherit;background:transparent;cursor:pointer;
    border:none;border-radius:6px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;
}
button {display:grid;place-items:center;flex:0 0 30px;width:30px;opacity:.82}
button:disabled,select:disabled {opacity:.4;cursor:default}
button:not(:disabled):hover,select:hover,[aria-expanded=true] {
    opacity:1;background:color-mix(in srgb,var(--accent) 18%,transparent);
}
:focus-visible {outline:2px solid var(--accent);outline-offset:-2px}
svg{display:block;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;
    stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
select {flex:1 1 0;width:0;opacity:.85}
option {color:CanvasText;background:Canvas}
input {width:100%;cursor:text}
input::placeholder {font-style:italic;opacity:.6;color:inherit}
.ccp-search,.ccp-actions,.ccp-nav {display:flex;align-items:center;min-width:0}
.ccp-switch {flex:1 1 0;min-width:0;position:relative}
#msCcpBarChatName {
    display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;
    padding:0 7px;text-align:left;opacity:.9;
}
#msCcpBarChatName span,.ccp-choice span {
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;
}
#msCcpBarChatName svg {width:13px;height:13px;flex:none}
#msCcpBarChatName[aria-expanded=true] svg {transform:rotate(180deg)}
#msCcpBarChatName[aria-expanded=false] {background:transparent}
#msCcpBarChatName[data-dismissed] {outline:none}
.ccp-options {
    position:absolute;z-index:2;left:0;top:calc(100% + 5px);
    width:min(430px,max(100%,230px),calc(100cqw - 84px));
    max-height:min(350px,44dvh);overflow-y:auto;overscroll-behavior:contain;
    padding:4px;scroll-padding:4px;scrollbar-width:thin;
    border-radius:12px;border:1px solid var(--line);color:inherit;
    background:color-mix(in srgb,var(--fill) 94%,currentColor 6%);
    backdrop-filter:blur(20px) saturate(120%);box-shadow:0 8px 26px #0003;
}
.ccp-choice {
    cursor:pointer;display:flex;align-items:center;justify-content:space-between;
    gap:10px;padding:8px 10px;min-height:36px;border-radius:8px;
}
.ccp-choice[aria-selected=true] {background:color-mix(in srgb,var(--accent) 17%,transparent)}
.ccp-choice[aria-selected=true]::after {content:"✓";color:var(--accent);font-weight:bold}
.ccp-choice[data-cursor],.ccp-choice:hover {background:color-mix(in srgb,var(--accent) 27%,transparent)}
.ccp-options .ccp-empty {padding:8px}
@media (pointer:coarse) {.ccp-choice{min-height:44px}}
.ccp-search {flex:0 1 21%;position:relative}
.ccp-nav,.ccp-notice {
    position:absolute;right:0;top:100%;padding:0 5px;
    background:var(--fill);border:1px solid var(--line);border-radius:8px;
    backdrop-filter:blur(16px);font-size:13px;
}
.ccp-notice {padding:8px;pointer-events:none}
#msCcpProfiles {
    min-height:32px;border-radius:0 0 10px 10px;
    padding:1px 10px;border-top:0;gap:10px;
}
#msCcpProfiles select {height:30px}
#msCcpProfiles .offline {opacity:.6;font-style:italic}
@container (max-width:520px) {
    .ccp-search {flex:1 1 60px;order:1}
    .ccp-actions {order:2}
    .ccp-switch {flex:1 1 calc(100% - 100px)}
    button {flex-basis:36px;height:38px}
}
@media (pointer:coarse) {
    button,input,select,#msCcpProfiles select {height:40px}
}
`;

const paths = {
    'box-archive':'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
    plug:'M9 3v5m6-5v5M5 8h14M7 8v4a5 5 0 0 0 10 0V8m-5 9v4',
    'address-book':'M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5zM3 8h3m-3 8h3M15 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0M9 17a4 4 0 0 1 8 0',
    comments:'M8 16l-5 3 1-5a7 7 0 1 1 4 2zM13 18a6 6 0 0 0 5 1l4 2-1-4a6 6 0 0 0-2-9',
    edit:'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M9 15l4-1 9-9-3-3-9 9z',
    trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    times:'M5 5l14 14M5 19 19 5',
    'chevron-up':'M5 15l7-7 7 7','chevron-down':'M5 9l7 7 7-7',
};

function toolbarIcon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths[name]);
    svg.append(path);
    return svg;
}

function frame(id) {
    const element = document.createElement('div');
    element.id = id;
    element.dataset.ccp = '';
    return element;
}

function makeIcon(name, native = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ccp-icon';
    if (!native) {
        button.append(toolbarIcon(name));
        return button;
    }
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-fw fa-' + name;
    icon.setAttribute('aria-hidden','true');
    button.append(icon);
    return button;
}

function makeDraggable(panel, grip) {
    let drag;
    function move(x, y) {
        const top = document.getElementById('top-bar')?.getBoundingClientRect().bottom || 0;
        panel.style.left = Math.max(0, Math.min(x,innerWidth-panel.offsetWidth))+'px';
        panel.style.top = Math.max(top, Math.min(y,innerHeight-panel.offsetHeight))+'px';
    }
    grip.onpointerdown = event => {
        if (event.button !== 0 || !event.isPrimary || event.target.closest('button')) return;
        const box = panel.getBoundingClientRect();
        drag = {x:event.clientX-box.x,y:event.clientY-box.y};
        grip.setPointerCapture(event.pointerId);
    };
    grip.onpointermove = event => {
        if (drag && grip.hasPointerCapture(event.pointerId)) move(event.clientX-drag.x,event.clientY-drag.y);
    };
    grip.onlostpointercapture = () => { drag = null; };
    window.addEventListener('resize', () => {
        if (!panel.hidden) move(panel.offsetLeft,panel.offsetTop);
    });
    return () => move(panel.offsetLeft,panel.offsetTop);
}

export function mountChatBar(chat, api) {
    const shell = chat?.parentElement;
    if (!shell || document.getElementById('extensionTopBar')) return () => {};
    const context = () => globalThis.SillyTavern?.getContext?.() || {};
    const bar = frame('msCcpBar');
    const profiles = frame('msCcpProfiles');
    const side = frame('msCcpSidebar');
    const fields = {};
    const get = key => fields[key];
    const label = id => labels[id][api.getLanguage() === 'ru' ? 0 : 1];
    let locale, current, generation = 0, busy = false, archived = false, items = [], loading = false;
    const chatKey = ctx => JSON.stringify([ctx.groupId,ctx.characterId,ctx.getCurrentChatId?.()]);
    const prefs = 'MistraelSL_CharacterChatPills_';
    const save = (key, value) => localStorage.setItem(prefs+key,value ? '1' : '0');
    const saved = key => localStorage.getItem(prefs+key) === '1';

    for (const [key,[suffix,icon]] of Object.entries(iconButtons)) {
        const button = fields[key] = makeIcon(icon);
        button.id = 'msCcpBar'+suffix;
    }
    const switcher = document.createElement('div');
    switcher.className = 'ccp-switch';
    const names = document.createElement('button');
    names.id = 'msCcpBarChatName';
    names.type = 'button';
    names.setAttribute('role','combobox');
    names.setAttribute('aria-expanded','false');
    names.setAttribute('aria-haspopup','listbox');
    const title = document.createElement('span');
    names.append(title,toolbarIcon('chevron-down'));
    const optionsBox = document.createElement('div');
    optionsBox.className = 'ccp-options';
    optionsBox.id = 'ccp-chat-options';
    optionsBox.setAttribute('role','listbox');
    optionsBox.hidden = true;
    names.setAttribute('aria-controls',optionsBox.id);
    switcher.append(names,optionsBox);
    const search = document.createElement('div');
    search.className = 'ccp-search';
    search.innerHTML = '<input id="msCcpBarSearchInput" type="search" maxlength="256" autocomplete="off"><div class="ccp-nav" hidden><output></output></div>';
    fields.query = search.firstElementChild;
    fields.navigation = search.lastElementChild;
    fields.count = fields.navigation.firstElementChild;
    fields.prev = makeIcon('chevron-up');
    fields.next = makeIcon('chevron-down');
    fields.navigation.append(fields.prev,fields.next);
    const clearSearch = messageSearch(chat,get);
    const actions = document.createElement('div');
    actions.className = 'ccp-actions';
    actions.append(fields.manager,fields.create,fields.rename,fields.remove);
    const closeHost = document.createElement('ms-ccp-close');
    const closeRoot = closeHost.attachShadow({mode:'open'});
    const closeStyle = document.createElement('style');
    closeStyle.textContent = `
        :host {all:initial!important;display:grid!important;place-items:center!important;
            width:clamp(24px,6vw,42px)!important;height:100%!important;flex:0 1 42px!important;
            align-self:center!important;pointer-events:auto!important;color:var(--SmartThemeBodyColor,#eee)!important}
        button{display:grid;place-items:center;height:100%;width:100%;min-height:26px;
            padding:0;border:none;background:none;color:inherit;opacity:.65;cursor:pointer}
        svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}
        button:hover,button:focus-visible{opacity:1;color:var(--SmartThemeQuoteColor,#baa7fb)}
    `;
    closeRoot.append(closeStyle,fields.close);
    function placeClose() {
        const top = document.getElementById('top-settings-holder');
        const anchor = document.getElementById('ai-config-button');
        if (top && anchor?.parentElement === top) {
            if (closeHost.nextElementSibling !== anchor) top.insertBefore(closeHost,anchor);
        } else if (closeHost.parentNode !== actions) actions.append(closeHost);
    }
    bar.append(fields.chats,fields.profiles,switcher,search,actions);
    profiles.innerHTML = '<i class="fa-solid fa-plug" aria-hidden="true"></i><select id="msCcpProfilesSelect"></select><span id="msCcpProfilesStatus"></span>';
    profiles.firstElementChild.replaceWith(toolbarIcon('plug'));
    const profile = profiles.querySelector('select');
    side.innerHTML = '<div class="ccp-grip"><strong></strong></div><input type="search" autocomplete="off"><div id="msCcpSidebarContainer"></div><button type="button" class="ccp-archive"></button>';
    const grip = side.firstElementChild;
    const dismiss = makeIcon('times',true);
    grip.append(dismiss);
    const rows = side.querySelector('#msCcpSidebarContainer');
    const filter = side.querySelector('input');
    const archive = side.lastElementChild;
    const position = makeDraggable(side,grip);
    const notice = document.createElement('div');
    notice.className = 'ccp-notice';
    notice.setAttribute('role','status');
    notice.hidden = side.hidden = profiles.hidden = true;
    bar.append(notice);
    const toolbar = document.createElement('ms-ccp-toolbar');
    const shadow = toolbar.attachShadow({mode:'open'});
    const style = document.createElement('style');
    style.textContent = toolbarStyles;
    shadow.append(style,bar,profiles);
    let retired = false;
    function detach() {
        profileObserver.disconnect();
        clearSearch();
        clearTimeout(timer);
        closeChoices();
        notice.hidden = profiles.hidden = side.hidden = true;
        closeHost.remove();
        toolbar.remove();
        side.remove();
    }
    let timer;
    function warn(key = 'failed') {
        clearTimeout(timer);
        notice.textContent = label(key);
        notice.hidden = false;
        timer = setTimeout(() => {notice.hidden = true;},2800);
    }
    function describe(node, text) {
        node.setAttribute('aria-label',text);
        node.title = text;
    }
    function localize() {
        for (const key of [...Object.keys(iconButtons),'prev','next']) describe(get(key), label(key));
        optionsBox.setAttribute('aria-label',label('chats'));
        describe(fields.query,label('find'));
        fields.query.placeholder = label('placeholder');
        describe(profile,label('profiles'));
        describe(dismiss,label('done'));
        grip.firstElementChild.textContent = label('chats');
        filter.placeholder = label('filter');
        describe(filter,label('filter'));
    }
    function toggle(key, panel, show) {
        panel.hidden = !show;
        get(key).setAttribute('aria-controls',panel.id);
        get(key).setAttribute('aria-expanded',String(show));
    }

    // Only list labels are mirrored. The native control owns all profile data.
    let source, options = [];
    function status() {
        const active = document.querySelector('.online_status_indicator.success');
        const field = profiles.lastElementChild;
        field.textContent = label(active ? 'online' : 'offline');
        field.classList.toggle('offline',!active);
    }
    function updateProfiles() {
        if (profiles.hidden) return;
        source = document.getElementById('connection_profiles');
        options = Array.from(source?.options || []);
        profile.replaceChildren(...options.map(option => {
            const copy = document.createElement('option');
            copy.textContent = option.label;
            copy.disabled = option.disabled;
            return copy;
        }));
        profile.disabled = !options.length || source.disabled;
        if (options.length) profile.selectedIndex = source.selectedIndex;
        else profile.add(new Option(label('unavailable')));
        status();
    }
    const profileObserver = new MutationObserver(updateProfiles);
    function showProfiles(show) {
        profileObserver.disconnect();
        toggle('profiles',profiles,show);
        if (!show) return;
        updateProfiles();
        if (source) profileObserver.observe(source,{childList:true,subtree:true,attributeFilter:['disabled','selected']});
    }
    fields.profiles.onclick = () => {
        showProfiles(profiles.hidden);
        save('profiles',!profiles.hidden);
    };
    document.addEventListener('change', event => {
        if (event.target === source && !profiles.hidden) profile.selectedIndex = source.selectedIndex;
    });
    profile.onchange = () => {
        const index = profile.selectedIndex;
        if (index < 0 || !source?.isConnected || source.disabled || !options[index] ||
            options[index].disabled || source.options[index] !== options[index]) return updateProfiles();
        source.selectedIndex = index;
        source.dispatchEvent(new Event('change',{bubbles:true}));
    };

    function record(row, ctx) {
        const name = String(row.file_name).replace(/\.jsonl$/i,'');
        const entry = {avatar:ctx.groupId ? 'group:'+ctx.groupId : ctx.characters?.[ctx.characterId]?.avatar};
        const marked = fn => (fn(entry,{file_name:name}) || fn(entry,{file_name:name+'.jsonl'}));
        return {name, key:name.toLocaleLowerCase(), star:marked(api.isFavoriteChat), archived:marked(api.isArchivedChat),
            date:api.getChatTimestamp(row), preview:String(row.mes || '').slice(0,200),
            count:row.chat_items, size:row.file_size};
    }
    function paintRows() {
        if (side.hidden) return;
        if (loading) { rows.textContent = label('loading'); return; }
        const query = filter.value.trim().toLocaleLowerCase();
        const fragment = document.createDocumentFragment();
        const active = context().getCurrentChatId?.();
        const formatter = new Intl.DateTimeFormat(locale,{dateStyle:'short'});
        for (const item of items) {
            if (item.archived !== archived || !item.key.includes(query)) continue;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ccp-chat-row';
            button.setAttribute('aria-current',String(item.name === active));
            button.title = item.name;
            button.innerHTML = '<span class="ccp-name-line"><span class="ccp-name"></span><small></small></span><span class="ccp-message-line"><span class="ccp-message"></span><small class="ccp-stats"></small></span>';
            button.querySelector('.ccp-name').textContent = (item.star ? '★ ' : '') + item.name;
            if (item.date > 0 && item.date < 8.64e15) button.querySelector('small').textContent = formatter.format(item.date);
            button.querySelector('.ccp-message').textContent = item.preview;
            button.querySelector('.ccp-stats').textContent = [item.count != null ? '💬 '+item.count : '',item.size].filter(Boolean).join(' · ');
            button.onclick = () => switchTo(item.name);
            fragment.append(button);
        }
        rows.replaceChildren(fragment.childNodes.length ? fragment : label('empty'));
        archive.hidden = !items.some(item => item.archived);
        archive.textContent = label(archived ? 'chats' : 'archive');
    }
    function showSide(show) {
        toggle('chats',side,show);
        if (show) {
            paintRows();
            position();
        }
    }
    fields.chats.onclick = dismiss.onclick = () => {
        showSide(side.hidden);
        save('sidebar',!side.hidden);
    };
    filter.oninput = paintRows;
    archive.onclick = () => {archived = !archived;paintRows();};
    side.onkeydown = event => {
        if (event.key === 'Escape') dismiss.click();
        event.stopPropagation();
    };
    bar.onkeydown = event => event.stopPropagation();

    let choices = [], cursor = -1;
    let prefix = '', lastKey = 0;
    function closeChoices(dismissed = true) {
        if (optionsBox.hidden) return;
        optionsBox.hidden = true;
        names.setAttribute('aria-expanded','false');
        names.removeAttribute('aria-activedescendant');
        names.toggleAttribute('data-dismissed',dismissed);
        optionsBox.replaceChildren();
        cursor = -1;
        prefix = '';
    }
    function highlight(index, keyboard = true) {
        if (!choices.length) return;
        optionsBox.children[cursor]?.removeAttribute('data-cursor');
        cursor = Math.max(0, Math.min(choices.length-1,index));
        const row = optionsBox.children[cursor];
        row.toggleAttribute('data-cursor',keyboard);
        names.setAttribute('aria-activedescendant',row.id);
        const top = row.offsetTop, bottom = top + row.offsetHeight;
        if (top < optionsBox.scrollTop) optionsBox.scrollTop = top - 4;
        if (bottom > optionsBox.scrollTop + optionsBox.clientHeight) {
            optionsBox.scrollTop = bottom - optionsBox.clientHeight + 4;
        }
    }
    function openChoices() {
        names.removeAttribute('data-dismissed');
        names.setAttribute('aria-expanded','true');
        const fragment = document.createDocumentFragment();
        for (const [i,name] of choices.entries()) {
            const row = document.createElement('div');
            row.className = 'ccp-choice';
            row.id = 'ccp-choice-' + i;
            row.setAttribute('role','option');
            row.setAttribute('aria-selected',String(name === names.value));
            row.title = name;
            const text = document.createElement('span');
            text.textContent = name;
            row.append(text);
            fragment.append(row);
        }
        if (!choices.length) {
            const empty = document.createElement('div');
            empty.className = 'ccp-empty';
            empty.textContent = label(loading ? 'loading' : 'empty');
            fragment.append(empty);
        }
        optionsBox.replaceChildren(fragment);
        optionsBox.hidden = false;
        highlight(choices.indexOf(names.value),false);
    }
    function selectChoice(name) {
        closeChoices();
        if (name) void switchTo(name);
    }
    names.onclick = () => optionsBox.hidden ? openChoices() : closeChoices();
    names.onblur = () => names.removeAttribute('data-dismissed');
    optionsBox.onmousedown = event => event.preventDefault();
    optionsBox.onclick = event => {
        const row = event.target.closest('[role=option]');
        if (row) selectChoice(row.title);
    };
    document.addEventListener('pointerdown', event => {
        if (!optionsBox.hidden && !event.composedPath().includes(switcher)) closeChoices();
    },true);
    document.addEventListener('keydown', event => {
        if (optionsBox.hidden || event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        closeChoices();
    },true);
    names.onkeydown = event => {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        const key = event.key;
        if (key === 'Tab') return closeChoices(false);
        if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            if (optionsBox.hidden) openChoices();
            else selectChoice(choices[cursor]);
            return;
        }
        if (!['ArrowDown','ArrowUp','Home','End'].includes(key) && key.length !== 1) return;
        event.preventDefault();
        if (optionsBox.hidden) openChoices();
        if (key === 'ArrowDown') highlight(cursor+1);
        else if (key === 'ArrowUp') highlight(cursor-1);
        else if (key === 'Home') highlight(0);
        else if (key === 'End') highlight(choices.length-1);
        else {
            const time = performance.now();
            prefix = (time-lastKey < 700 ? prefix : '') + key.toLocaleLowerCase();
            lastKey = time;
            const index = choices.findIndex(name => name.toLocaleLowerCase().startsWith(prefix));
            if (index >= 0) highlight(index);
        }
    };
    function paintNames(active) {
        const unique = new Set(items.filter(item => !item.archived).map(item => item.name));
        if (active) unique.add(active);
        choices = [...unique].sort(new Intl.Collator(locale,{numeric:true}).compare);
        names.value = active || '';
        title.textContent = names.title = active || label('none');
        names.setAttribute('aria-label',label('chats') + ' · ' + title.textContent);
        if (!optionsBox.hidden) openChoices();
    }
    function valid(ticket) {
        return ticket === generation && current === chatKey(context()) && bar.isConnected;
    }
    const groupModule = () => import('../../../group-chats.js');
    async function readChats(ctx) {
        if (ctx.groupId) return (await groupModule()).getGroupPastChats(ctx.groupId);
        const native = await api.getScriptModule();
        return typeof native?.getPastCharacterChats === 'function'
            ? native.getPastCharacterChats(ctx.characterId)
            : api.fetchCharacterChats(ctx.characters[ctx.characterId].avatar);
    }
    function describeRows(data,ctx) {
        return data.filter(row => row?.file_name).map(row => record(row,ctx))
            .sort((a,b) => b.star - a.star || b.date - a.date);
    }
    async function load(ctx, ticket) {
        try {
            const data = await readChats(ctx);
            if (!valid(ticket)) return;
            items = describeRows(data,ctx);
        } catch {
            if (!valid(ticket)) return;
            const group = ctx.groups?.find(group => group.id === ctx.groupId);
            if (ctx.groupId && group?.chats) items = group.chats.map(file_name => record({file_name},ctx));
            else if (!side.hidden) warn();
        } finally {
            if (valid(ticket)) {
                loading = false;
                paintNames(ctx.getCurrentChatId?.());
                paintRows();
            }
        }
    }

    function sync(force = false) {
        if (retired) return;
        const ctx = context();
        const active = ctx.getCurrentChatId?.();
        const inChat = Boolean(ctx.groupId) || ctx.characterId != null;
        const visible = api.barEnabled() && (inChat || Boolean(active)) && !chat.querySelector('.welcomePanel');
        if (!visible) {
            if (toolbar.isConnected) {
                generation++;
                current = undefined;
                items = [];
                rows.replaceChildren();
                detach();
            }
            return;
        }
        if (!toolbar.isConnected) {
            shell.insertBefore(toolbar,chat);
            document.body.append(side);
        }
        placeClose();
        toolbar.toggleAttribute('data-moving',document.body.classList.contains('movingUI'));
        const key = chatKey(ctx);
        const language = api.getLanguage();
        if (!force && key === current && language === locale) return;
        if (locale !== language) {
            locale = language;
            localize();
        }
        generation++;
        current = key;
        closeChoices();
        items = [];
        archived = false;
        filter.value = '';
        clearSearch();
        loading = inChat;
        fields.rename.disabled = !active || !ctx.renameChat;
        fields.remove.disabled = !active || !ctx.executeSlashCommandsWithOptions;
        fields.chats.disabled = !inChat;
        names.disabled = !inChat;
        paintNames(active);
        showSide(inChat && saved('sidebar'));
        showProfiles(saved('profiles'));
        if (inChat) void load(ctx,generation);
    }
    const generating = () => {
        const ctx = context();
        return typeof ctx.isGenerating === 'function' ? ctx.isGenerating() : ctx.isGenerating === true;
    };
    async function perform(task) {
        if (busy || !valid(generation)) return;
        if (generating()) return warn('wait');
        clearTimeout(timer);
        notice.hidden = true;
        const ticket = generation;
        busy = true;
        try {
            await task(context(), () => valid(ticket) && !generating());
        } catch {
            if (valid(ticket)) warn();
        } finally {
            busy = false;
            sync();
        }
    }
    async function switchTo(name) {
        const ctx = context();
        names.value = ctx.getCurrentChatId?.() || '';
        if (!name || name === names.value) return;
        await perform(async ctx => {
            if (ctx.groupId) await ctx.openGroupChat(ctx.groupId,name);
            else await ctx.openCharacterChat(name);
            if (innerWidth <= 700 && !side.hidden) dismiss.click();
        });
    }

    fields.manager.onclick = () => {
        if (generating()) return warn('wait');
        if (!valid(generation) || busy) return;
        openHistory({...api,context,readChats,describeRows,groupModule,generating,switchTo,
            create:()=>fields.create.click(), onClose:()=>sync(true)});
    };
    for (const [key,id] of Object.entries({create:'option_start_new_chat',close:'option_close_chat'})) {
        get(key).onclick = () => perform(() => {
            const target = document.getElementById(id);
            if (!target) throw new Error('Missing native command');
            target.click();
        });
    }
    fields.rename.onclick = () => perform(async (ctx, active) => {
        const name = ctx.getCurrentChatId();
        const next = await api.askForName(label('rename'),name);
        if (name && next && next !== name && active()) await ctx.renameChat(name,next);
    });
    fields.remove.onclick = () => perform(async (ctx, active) => {
        if (!ctx.getCurrentChatId()) return;
        const confirmed = await api.confirmAction(label('remove'),label('confirm'));
        if (confirmed && active()) await ctx.executeSlashCommandsWithOptions('/delchat');
    });

    const ctx = context();
    const events = ctx.eventTypes ?? ctx.event_types;
    const on = (name, fn) => { if (events?.[name]) ctx.eventSource?.on(events[name],fn); };
    for (const name of ['CHAT_CHANGED','CHAT_RENAMED','CHAT_DELETED','GROUP_CHAT_DELETED','CHAT_CREATED',
        'GROUP_CHAT_CREATED','CHARACTER_RENAMED','APP_READY']) {
        on(name, () => {
            api.invalidateRecent();
            if (name.endsWith('_DELETED') && document.querySelector('ms-ccp-history')) return;
            sync(true);
        });
    }
    on('ONLINE_STATUS_CHANGED', () => { if (!profiles.hidden) status(); });
    // If the standalone plugin mounts later, leave its controls and IDs to it.
    const observer = new MutationObserver(() => {
        if (!shell.querySelector('#extensionTopBar:not([data-ccp])')) return;
        observer.disconnect();
        retired = true;
        detach();
    });
    observer.observe(shell,{childList:true});
    sync();
    return sync;
}
