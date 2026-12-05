// Живой чат без ключей: Twitch (анонимный IRC по WebSocket) и Kick (гостевой токен через локальный мост tools/chatbridge.js).
// onMessage(platform, user, text). Каналы по умолчанию — KAI: twitch kai_blockchain, kick chatroom 132607858 (kaiblockchain).
export const chatState = { twitch: 'off', kick: 'off', msgs: { twitch: 0, kick: 0 }, last: '' };
const seen = (p, u, t) => { chatState.msgs[p]++; chatState.last = `${p} ${u}: ${t}`.slice(0, 80); };

export function connectTwitch(channel, onMessage) {
  let ws, alive = true;
  const open = () => {
    chatState.twitch = 'connecting';
    ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags'); ws.send('PASS SCHMOOPIIE');
      ws.send('NICK justinfan' + Math.floor(10000 + Math.random() * 80000)); ws.send('JOIN #' + channel.toLowerCase());
    };
    ws.onmessage = (e) => {
      for (const line of String(e.data).split('\r\n')) {
        if (!line) continue;
        if (line.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
        if (/ 366 /.test(line) || / JOIN #/.test(line)) chatState.twitch = 'on';
        const m = line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
        if (m) {
          const dn = (m[1] || '').match(/display-name=([^;]*)/);
          seen('twitch', (dn && dn[1]) || m[2], m[3]); onMessage('twitch', (dn && dn[1]) || m[2], m[3]);
        }
      }
    };
    ws.onclose = () => { chatState.twitch = 'off'; if (alive) setTimeout(open, 4000); };
    ws.onerror = () => ws.close();
  };
  open();
  return () => { alive = false; ws && ws.close(); };
}

export function connectKick(chatroomId, onMessage, bridge = 'http://localhost:8788') {
  // Kick пускает в чат только без заголовка Origin, поэтому сообщения идут через локальный мост tools/chatbridge.js (без ключей).
  chatState.kick = 'connecting';
  const es = new EventSource(`${bridge}/kick?room=${encodeURIComponent(chatroomId)}`);
  es.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.type === 'state') chatState.kick = m.state;
    else if (m.type === 'msg') { chatState.kick = 'on'; seen('kick', m.user, m.text); onMessage('kick', m.user, m.text); }
  };
  es.onerror = () => { chatState.kick = 'off'; };   // EventSource сам переподключится
  return () => es.close();
}

// Разбор команды из сообщения: направление 0..3 (север, восток, юг, запад), миссия 1..5, буст.
const DIRS = [
  ['!n', '!north', '!с', '!север', '!up', '!вверх', '!↑'],
  ['!e', '!east', '!в', '!восток', '!right', '!вправо', '!→'],
  ['!s', '!south', '!ю', '!юг', '!down', '!вниз', '!↓'],
  ['!w', '!west', '!з', '!запад', '!left', '!влево', '!←'],
];
export function parseCommand(text) {
  const w = String(text).trim().toLowerCase().split(/\s+/)[0] || '';
  for (let i = 0; i < 4; i++) if (DIRS[i].includes(w)) return { dir: i };
  const m = w.match(/^!(?:m|миссия|mission)?([1-5])$/); if (m) return { mission: +m[1] };
  if (['!boost', '!буст', '!go', '!газ'].includes(w)) return { boost: true };
  return null;
}
