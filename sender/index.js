const express = require('express');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());
// prepare whastapp client
const client = new Client({
  authStrategy: new LocalAuth(),  
  authTimeoutMs: 60000,        // session is saved. no need to scan qr again
  puppeteer: { 
    headless: false,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['no-sandbox' , 'disable-setuid-sandbox' ]}  // without any problem , this setting let to run chrome that opens in the bg
});
let ready = false; 
// manage whatsapp events
client.on('qr', qr => qrcode.generate(qr, { small: true }));
client.on('ready', () => { ready = true; console.log('WhatsApp is ready'); });
client.on('disconnected', () => { ready = false; console.log('Disconnected'); });
client.initialize();
// retrieve whatsapp groups
app.get('/groups', async (req, res) => {
  if (!ready) return res.status(503).json({ error: 'not ready' });
  const chats = await client.getChats();
  res.json(chats.filter(c => c.isGroup)
                .map(c => ({ id: c.id._serialized, name: c.name })));
});
// s
// API that send media to group 
app.post('/send', async (req, res) => {
  const { group_id, file_path, caption } = req.body;
  try {
    if (!ready) throw new Error('not ready');
    const media = MessageMedia.fromFilePath(file_path);
    await client.sendMessage(group_id, media, { caption });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(3000, '127.0.0.1');