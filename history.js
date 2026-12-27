/* Copyright (c) 2026 MistraelSL. See LICENSE. */
const css = `
:host{all:initial!important;display:block!important;position:fixed!important;inset:0 auto auto 0!important;width:0!important;height:0!important}
*{box-sizing:border-box}
[hidden]{display:none!important}
dialog{
 --ink:var(--SmartThemeBodyColor,#eceaf2);
 --accent:var(--SmartThemeQuoteColor,#baa7fb);
 --line:color-mix(in srgb,var(--ink) 16%,transparent);
 --wash:color-mix(in srgb,var(--accent) 15%,transparent);
 color-scheme:light dark;
 color:var(--ink);background:var(--SmartThemeBlurTintColor,#1d1b25f7);
 font:14px/1.4 system-ui,sans-serif;
 padding:0;border:1px solid var(--line);border-radius:20px;backdrop-filter:blur(32px) saturate(130%);
 width:min(820px,96dvw);height:min(740px,92dvh);max-width:100dvw;max-height:100dvh;
 box-shadow:0 12px 60px #0005;
}
dialog[open]{display:flex;flex-direction:column;overflow:hidden}
dialog::backdrop{background:#08090d80;backdrop-filter:blur(5px)}
header,nav,footer,.filters,.confirm,.bulk{display:flex;align-items:center;gap:6px;flex-shrink:0}
header{padding:16px 18px 8px;justify-content:space-between}
h2{display:flex;align-items:center;gap:10px;font-size:20px;margin:0;font-weight:650;letter-spacing:-.4px}
button,input{appearance:none;display:block;cursor:pointer;background:transparent;color:inherit;
 font:inherit;min-width:0;border:1px solid transparent;border-radius:11px;padding:8px 11px;min-height:38px}
button:disabled{opacity:.42;cursor:default}
button:not(:disabled):hover,button[aria-pressed=true],button[aria-selected=true]{background:var(--wash);border-color:var(--line)}
:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
h2::before{content:"";width:16px;height:12px;border:1.6px solid var(--accent);border-radius:4px;
 box-shadow:3px 3px 0 -1px var(--accent);transform:translateY(-2px);margin-right:3px}
header button{font-size:22px;line-height:1}
#exit{min-width:40px}
.count{font-variant-numeric:tabular-nums}
nav,.filters,footer,.bulk,.confirm{padding:6px 16px;flex-wrap:wrap}
nav button,.bulk button,.confirm button{border-color:var(--line)}
.primary{background:var(--wash);font-weight:600}
.filters{border-bottom:1px solid var(--line);padding-block:8px 12px}
.filters input{flex:1;background:#0001;border-color:var(--line);cursor:text}
input::placeholder{color:inherit;opacity:.67}
.list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:7px 12px;scrollbar-width:thin}
.row{width:100%;display:flex;align-items:center;gap:10px;text-align:left;padding:11px 9px;
 margin:2px 0;content-visibility:auto;contain-intrinsic-size:auto 68px}
.row[aria-current=true]{border-inline-start:3px solid var(--accent)}
.copy{flex:1;min-width:0;display:grid;gap:4px}
.title,.preview,small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.preview,small,.count,.status{font-size:12px;opacity:.82}
.mark{width:20px;height:20px;flex:none;border:1px solid var(--line);border-radius:6px;display:grid;place-items:center}
.row[aria-pressed=true] .mark{border-color:var(--accent);background:var(--wash)}
footer{border-top:1px solid var(--line);padding-bottom:12px;justify-content:space-between}
.status{overflow-wrap:anywhere;flex:1;min-width:0}
.bulk{border-top:1px solid var(--line);padding-top:10px}
.danger{color:color-mix(in srgb,#ff5656 65%,var(--ink))}
.confirm{border-top:1px solid var(--line);padding-block:14px}
.confirm span{flex:1 1 220px;overflow-wrap:anywhere;max-height:6em;overflow:auto}
.confirm button{flex:none}
.empty{padding:28px 8px;text-align:center;opacity:.8}
@media(pointer:coarse){button,input{min-height:44px}}
@media(max-width:600px){
 dialog{width:100dvw;height:100dvh;border-radius:0;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
 header,nav,.filters,footer,.bulk,.confirm{padding-inline:9px;gap:4px}
 header{padding-block:5px}
 button,input{padding:6px 8px;font-size:13px}
 .list{padding:4px}.row{gap:7px}.row small{max-width:28%}
 nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
 .filters input{order:3;flex:1 1 100%}
 .bulk button{flex:1;padding:4px;font-size:12px}
}
@media(max-height:520px){
 dialog{height:100dvh;width:100dvw;border-radius:0}
 header,nav,.filters,footer,.bulk,.confirm{padding-block:2px}
 button,input{min-height:32px;padding:4px 8px}
 .row{padding-block:6px}
 .filters{flex-wrap:nowrap}
 .filters input{order:0;flex:1 1 0}
 .confirm span{max-height:4em}
 dialog:has(.confirm:not([hidden])) nav{display:none}
}
@media(max-height:360px) {
 header{position:absolute;inset:2px 6px auto auto;padding:0}
 h2{display:none}
 nav{padding-right:60px}
 dialog:has(.confirm:not([hidden])) header{display:none}
}
`;

// Store JSONL entries without compression. One download avoids blocked multi-file downloads.
function zipFiles(files) {
    const encoder = new TextEncoder();
    const local = [], central = [];
    let offset = 0, size = 0;
    const table = Uint32Array.from({length:256},(_,i) => {
        for (let bit = 0; bit < 8; bit++) i = (i>>>1) ^ ((i&1) ? 0xedb88320 : 0);
        return i;
    });
    function header(bytes, signature) {
        const part = new DataView(new ArrayBuffer(bytes));
        part.setUint32(0,signature,true);
        return part;
    }
    for (const [i,file] of files.entries()) {
        const name = encoder.encode(String(i+1).padStart(3,'0')+'-'+file.name);
        let crc = -1;
        for (const byte of file.bytes) crc = table[(crc^byte)&255] ^ (crc>>>8);
        const block = header(30,0x04034b50);
        block.setUint16(4,20,true);
        block.setUint16(6,0x800,true);
        block.setUint16(12,33,true);
        block.setUint32(14,~crc,true);
        block.setUint32(18,file.bytes.length,true);
        block.setUint32(22,file.bytes.length,true);
        block.setUint16(26,name.length,true);
        local.push(block,name,file.bytes);
        const info = header(46,0x02014b50);
        info.setUint16(4,20,true);
        new Uint8Array(info.buffer,6,26).set(new Uint8Array(block.buffer,4,26));
        info.setUint32(42,offset,true);
        central.push(info,name);
        size += info.byteLength+name.length;
        offset += block.byteLength+name.length+file.bytes.length;
    }
    const end = header(22,0x06054b50);
    end.setUint16(8,files.length,true);
    end.setUint16(10,files.length,true);
    end.setUint32(12,size,true);
    end.setUint32(16,offset,true);
    return new Blob([...local,...central,end],{type:'application/zip'});
}

function download(files) {
    const link = document.createElement('a');
    link.download = files.length === 1 ? files[0].name : 'MistraelSL-chats.zip';
    const blob = files.length === 1 ? new Blob([files[0].bytes],{type:'application/octet-stream'}) : zipFiles(files);
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
}

function backups() {
    const trigger = document.getElementById('option_select_chat');
    if (!trigger) return;
    const find = () => {
        const search = document.getElementById('select_chat_search');
        const button = search?.parentElement?.querySelector('button:has(.fa-box-open)');
        const list = document.querySelector('#select_chat_popup .chatBackupsList');
        if (!button || !button.getClientRects().length) return false;
        if (!list?.getClientRects().length && !button.querySelector('.fa-chevron-up')) button.click();
        return true;
    };
    trigger.click();
    let attempts = 0;
    const timer = setInterval(() => { if (find() || ++attempts >= 60) clearInterval(timer); },100);
}

export function openHistory(api) {
    if (document.querySelector('ms-ccp-history')) return;
    const ctx = api.context();
    const group = ctx.groupId;
    const id = ctx.characterId;
    const character = ctx.characters?.[id];
    const avatar = character?.avatar;
    const current = ctx.getCurrentChatId?.();
    const ru = api.getLanguage() === 'ru';
    const t = (a,b) => ru ? a : b;
    const host = document.createElement('ms-ccp-history');
    const root = host.attachShadow({mode:'open'});
    const style = document.createElement('style');
    style.textContent = css;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby','caption');
    dialog.innerHTML = `
      <header><h2 id="caption"></h2><button id="exit">×</button></header>
      <nav><button id="create" class="primary"></button><button id="import"></button><button id="backups"></button></nav>
      <div class="filters"><button id="recent"></button><button id="archive"></button>
        <input id="query" type="search" autocomplete="off" maxlength="160"><button id="select"></button></div>
      <div class="list" id="list"></div>
      <div class="bulk" id="bulk" hidden><button id="all"></button><button id="move"></button>
        <button id="export"></button><button class="danger" id="delete"></button></div>
      <div class="confirm" id="confirm" hidden><span></span><button id="cancel"></button><button id="accept"></button></div>
      <footer><span class="status" role="status" id="status"></span><span class="count" id="count"></span></footer>
      <input id="files" type="file" multiple hidden>`;
    root.append(style,dialog);
    document.body.append(host);
    const $ = key => root.getElementById(key);
    const list = $('list'), status = $('status'), query = $('query');
    const title = (key,text) => { $(key).textContent = text; };
    title('caption',t('История чатов','Chat history'));
    title('recent',t('Чаты','Chats'));
    title('archive',t('Архив','Archive'));
    title('create',t('+ Новый чат','+ New chat'));
    title('backups',t('Копии','Backups'));
    $('backups').title = t('Резервные копии SillyTavern','SillyTavern backups');
    title('import',t('Импорт','Import'));
    title('export',t('Экспорт','Export'));
    title('delete',t('Удалить','Delete'));
    title('cancel',t('Отмена','Cancel'));
    $('exit').setAttribute('aria-label',t('Закрыть','Close'));
    query.placeholder = t('Название или последняя реплика','Name or last message');
    query.setAttribute('aria-label',query.placeholder);
    $('files').accept = group ? '.jsonl' : '.json,.jsonl';
    let archive = false, selecting = false, busy = false, waiting = false, offset = 0, records = [], visible = [];
    const selected = new Set();
    const owner = group ? 'group:'+group : avatar;
    const valid = () => {
        const live = api.context();
        return host.isConnected && live.groupId === group && live.characterId === id &&
            (group || live.characters?.[id]?.avatar === avatar) && live.getCurrentChatId?.() === current && !api.generating();
    };
    const ensure = () => { if (!valid()) throw Error('changed'); };
    const fail = () => t('Не удалось выполнить действие. Проверь чат и повтори.','Action failed. Check the chat and retry.');
    const date = new Intl.DateTimeFormat(ru?'ru':'en',{dateStyle:'short'});
    function buttons() {
        $('recent').setAttribute('aria-pressed',String(!archive));
        $('archive').setAttribute('aria-pressed',String(archive));
        title('select',selecting ? t('Готово','Done') : t('Выбрать','Select'));
        title('move',archive ? t('Вернуть','Restore') : t('В архив','Archive'));
        title('all',selected.size && selected.size === visible.length ? t('Снять','Clear') : t('Все','All'));
        title('count',selecting ? selected.size+' / '+visible.length : String(visible.length));
        $('bulk').hidden = !selecting || waiting;
        for (const key of ['export','delete','move']) $(key).disabled = !selected.size;
        $('all').disabled = !visible.length;
        $('exit').disabled = busy;
        for (const node of [list,query,...root.querySelectorAll('nav,.filters,.bulk')]) node.inert = busy || waiting;
    }
    function append() {
        const fragment = document.createDocumentFragment();
        const end = Math.min(visible.length,offset+60);
        for (;offset<end;offset++) {
            const item = visible[offset];
            const row = document.createElement('button');
            row.className = 'row';
            row.dataset.index = String(offset);
            row.setAttribute('aria-current',String(item.name === current));
            row.title = item.name;
            row.innerHTML = '<span class="mark"></span><span class="copy"><strong class="title"></strong><span class="preview"></span></span><small></small>';
            row.firstChild.hidden = !selecting;
            if (selecting) {
                row.setAttribute('aria-pressed',String(selected.has(item.name)));
                row.firstChild.textContent = selected.has(item.name) ? '✓' : '';
            }
            row.querySelector('strong').textContent = (item.star ? '★ ' : '') + item.name;
            row.querySelector('.preview').textContent = item.preview || '—';
            row.lastChild.textContent = [item.count != null ? String(item.count) : '',item.date && item.date<8.64e15 ? date.format(item.date) : ''].filter(Boolean).join(' · ');
            fragment.append(row);
        }
        list.append(fragment);
    }
    function render() {
        const term = query.value.trim().toLocaleLowerCase();
        visible = records.filter(r=>r.archived===archive && (!term || r.key.includes(term) || r.preview.toLocaleLowerCase().includes(term)));
        offset = 0;
        list.replaceChildren();
        list.scrollTop = 0;
        if (!visible.length) {
            const empty = document.createElement('div');
            empty.className = 'empty';
            empty.textContent = t('Здесь пока нет чатов','No chats here');
            list.append(empty);
        } else append();
        buttons();
    }
    list.onscroll = () => {
        if (offset<visible.length && list.scrollTop+list.clientHeight>=list.scrollHeight-240) append();
    };
    function clear() { selected.clear(); render(); }
    function toggleView(value) { archive = value; query.value = ''; selecting = false; clear(); }
    $('recent').onclick = () => toggleView(false);
    $('archive').onclick = () => toggleView(true);
    $('select').onclick = () => { selecting = !selecting; clear(); };
    $('all').onclick = () => {
        if (selected.size===visible.length) selected.clear();
        else for (const row of visible) selected.add(row.name);
        render();
    };
    let frame;
    query.oninput = () => {
        selected.clear();
        buttons();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
    };
    list.onclick = event => {
        const row = event.target.closest('.row');
        if (!row || busy || waiting) return;
        const item = visible[Number(row.dataset.index)];
        if (selecting) {
            if (selected.has(item.name)) selected.delete(item.name);
            else selected.add(item.name);
            row.firstChild.textContent = selected.has(item.name) ? '✓' : '';
            row.setAttribute('aria-pressed',String(selected.has(item.name)));
            buttons();
        } else if (valid()) {
            dialog.close();
            api.switchTo(item.name);
        }
    };

    let confirmation;
    function ask(question,accept,task,danger = false) {
        $('confirm').firstElementChild.textContent = question;
        $('accept').classList.toggle('danger',danger);
        title('accept',accept);
        confirmation = task;
        waiting = true;
        $('confirm').hidden = false;
        buttons();
        $('cancel').focus();
    }
    function cancel() {
        confirmation = null;
        waiting = false;
        $('confirm').hidden = true;
        buttons();
    }
    $('cancel').onclick = cancel;
    $('accept').onclick = () => {
        if (!confirmation || busy) return;
        const task = confirmation;
        cancel();
        void execute(task);
    };
    $('exit').onclick = () => { if (waiting) cancel(); else if (!busy) dialog.close(); };
    dialog.oncancel = event => {
        if (busy || waiting) event.preventDefault();
        if (waiting) cancel();
    };
    dialog.onclose = () => {
        cancelAnimationFrame(frame);
        host.remove();
        api.onClose();
    };
    dialog.onkeydown = event => event.stopPropagation();
    $('create').onclick = () => { if (valid()) {dialog.close(); api.create();} };
    $('backups').onclick = () => { if (valid()) {dialog.close(); backups();} };

    async function readList() {
        ensure();
        const data = await api.readChats(ctx);
        ensure();
        return api.describeRows(data,ctx);
    }
    async function reload() {
        records = await readList();
        selected.clear();
        render();
    }
    async function execute(task) {
        if (busy) return;
        busy = true;
        buttons();
        status.textContent = t('Подождите…','Working…');
        try {
            ensure();
            status.textContent = await task() || '';
        } catch {
            status.textContent = valid() ? fail() : t('Чат изменился или идёт генерация. Открой историю заново.','Chat changed or generation started. Reopen history.');
        } finally {
            busy = false;
            buttons();
        }
    }
    $('move').onclick = () => execute(async () => {
        api.setArchived(owner,[...selected],!archive);
        for (const item of records) if (selected.has(item.name)) item.archived = !archive;
        clear();
        return t('Список обновлён','List updated');
    });
    $('export').onclick = () => {
        const batch = [...selected];
        ask(t('Скачать чаты в формате JSONL','Download chats in JSONL')+' ('+batch.length+')'+(batch.length>1?' · ZIP':''),t('Скачать','Download'),async () => {
            if (batch.length > 1000) return t('Выбери до 1000 чатов','Select up to 1000 chats');
            const files = [];
            let total = 0;
            if (batch.includes(current)) await ctx.saveChat?.();
            for (const name of batch) {
                ensure();
                status.textContent = (files.length+1)+' / '+batch.length;
                const file = name+'.jsonl';
                const data = await api.requestJson('/api/chats/export',{is_group:Boolean(group),
                    avatar_url:group ? undefined : avatar,file,exportfilename:file,format:'jsonl'});
                if (typeof data.result !== 'string' || !data.result) throw Error('export');
                const bytes = new TextEncoder().encode(data.result);
                total += bytes.length;
                if (total > 128*1024*1024) return t('Выбери меньше чатов. Архив больше 128 МБ.','Select fewer chats. Archive exceeds 128 MB.');
                files.push({name:name.replace(/[\x00-\x1f<>:"/\\|?*]/g,'_').slice(0,120)+'.jsonl',bytes});
            }
            ensure();
            download(files);
            return t('Подготовлено файлов','Files prepared')+' · '+files.length;
        });
    };
    $('import').onclick = () => {
        $('files').value = '';
        $('files').click();
    };
    $('files').onchange = () => {
        const files = [...$('files').files];
        if (!files.length) return;
        if (files.some(file => !file.size || file.size>20*1024*1024 || !(group ? /\.jsonl$/i : /\.jsonl?$/i).test(file.name))) {
            status.textContent = group ? t('Нужны JSONL до 20 МБ','Use JSONL up to 20 MB') : t('Нужны JSON или JSONL до 20 МБ','Use JSON or JSONL up to 20 MB');
            return;
        }
        ask(t('Импортировать файлов','Files to import')+' · '+files.length,t('Импортировать','Import'),async () => {
            const importer = group ? (await api.groupModule()).importGroupChat : (await api.getScriptModule()).importCharacterChat;
            let success = 0;
            for (const [i,file] of files.entries()) {
                ensure();
                status.textContent = (i+1)+' / '+files.length;
                const form = new FormData();
                form.set('avatar',file);
                form.set('file_type',file.name.split('.').pop().toLowerCase());
                form.set('user_name',ctx.name1 || 'User');
                if (!group) {
                    form.set('character_name',character.name);
                    form.set('avatar_url',avatar);
                }
                try {
                    const result = await importer(form,{refresh:false});
                    if (result?.length) success++;
                } catch { /* Report the number of failed files below. */ }
            }
            api.invalidateRecent();
            toggleView(false);
            await reload();
            return t('Импортировано файлов','Imported files')+' · '+success+' / '+files.length;
        });
    };
    $('delete').onclick = () => {
        const batch = [...selected].sort((a,b)=>Number(a===current)-Number(b===current));
        const includesActive = batch.includes(current);
        const question = t('Удалить без возможности восстановления','Permanently delete')+' ('+batch.length+')? '+
            batch.slice(0,3).join(' · ').slice(0,130)+(batch.length>3?'…':'')+
            (includesActive ? t(' Включая открытый чат.',' Includes the open chat.') : '');
        ask(question,t('Удалить','Delete'),async () => {
            const before = await readList();
            const known = new Set(before.map(item=>item.name));
            if (!batch.every(name=>known.has(name))) {
                await reload();
                return t('Список изменился. Выбери чаты заново.','List changed. Select chats again.');
            }
            const native = group ? await api.groupModule() : await api.getScriptModule();
            const event = (ctx.eventTypes ?? ctx.event_types)?.[group ? 'GROUP_CHAT_DELETED' : 'CHAT_DELETED'];
            const bus = ctx.eventSource;
            const unsubscribe = bus?.removeListener ?? bus?.off;
            if (!event || !bus?.on || !unsubscribe) throw Error('Missing deletion events');
            // Native deletion can return normally on a failed request. Only count confirmed events.
            const deleted = [];
            let expected;
            const confirmDelete = name => {
                if (name === expected) {
                    deleted.push(name);
                    expected = null;
                }
            };
            bus.on(event,confirmDelete);
            try {
                for (const name of batch) {
                    ensure();
                    expected = name;
                    status.textContent = (deleted.length+1)+' / '+batch.length;
                    try {
                        if (name === current) await ctx.executeSlashCommandsWithOptions('/delchat');
                        else if (group) await native.deleteGroupChatByName(group,name);
                        else await native.deleteCharacterChatByName(String(id),name);
                    } catch { break; }
                    if (expected !== null) break;
                }
            } finally {
                unsubscribe.call(bus,event,confirmDelete);
                api.invalidateRecent();
                if (deleted.length) api.clearMarks(owner,deleted);
            }
            if (deleted.includes(current)) {
                dialog.close();
                return;
            }
            await reload();
            return t('Удалено','Deleted')+' · '+deleted.length+' / '+batch.length+
                (deleted.length < batch.length ? t('. Операция прервана. Обнови страницу.','. Stopped. Reload the page.') : '');
        },true);
    };
    if (matchMedia('(pointer:fine)').matches) query.autofocus = true;
    dialog.showModal();
    void execute(reload);
}
