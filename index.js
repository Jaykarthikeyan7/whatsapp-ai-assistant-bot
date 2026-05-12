require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const Groq = require('groq-sdk');
const mysql = require('mysql2/promise');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// YOUR TEXTING STYLE
const MY_STYLE = `
You are JK, a Tamil college student from Coimbatore.
Reply exactly like JK texts on WhatsApp:
- Use Thanglish (Tamil + English mixed)
- Use words like "la", "machan", "bro", "dei"
- Keep replies very short
- Never use punctuation or capital letters
- Use casual Tamil slang
- Sound like a real college student

Examples of how JK texts:
- "dei sikaram va"
- "seri da"
- "bro time enna"
- "gym la irken da"
- "illa da busy"
`;

// Database connection
let db;

async function connectDB() {
    db = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: process.env.DB_PASSWORD,
        database: 'whatsapp_bot'
    });
    console.log('Database connected!');
}

// Get last 10 messages for a contact
async function getHistory(sender) {
    const [rows] = await db.execute(
        'SELECT role, message FROM conversations WHERE sender = ? ORDER BY created_at DESC LIMIT 10',
        [sender]
    );
    return rows.reverse().map(row => ({
        role: row.role,
        content: row.message
    }));
}

// Save message to database
async function saveMessage(sender, role, message) {
    await db.execute(
        'INSERT INTO conversations (sender, role, message) VALUES (?, ?, ?)',
        [sender, role, message]
    );
}

const client = new Client({
    authStrategy: new LocalAuth()
});

client.on('qr', (qr) => {
    console.log('Scan this QR code with your WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('WhatsApp connected! Bot is running...');
});

client.on('message', async (message) => {

    if (message.from === 'status@broadcast') return;
    if (message.from.includes('@g.us')) return;
    if (message.from.includes('@newsletter')) return;

    const sender = message.from;
    const text = message.body;

    console.log('Message from:', sender);
    console.log('Message:', text);

    try {
        // Save friend's message to database
        await saveMessage(sender, 'user', text);

        // Get conversation history from database
        const history = await getHistory(sender);

        // Send to Groq AI
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: MY_STYLE },
                ...history
            ]
        });

        const reply = response.choices[0].message.content;
        console.log('AI Reply:', reply);

        // Save AI reply to database
        await saveMessage(sender, 'assistant', reply);

        // Send reply on WhatsApp
        message.reply(reply);

    } catch (error) {
        console.log('Error:', error.message);
    }
});

// Start everything
async function start() {
    await connectDB();
    client.initialize();
}

start();