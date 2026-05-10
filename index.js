require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const Groq = require('groq-sdk');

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

// MEMORY - stores conversation history for each contact
const conversations = {};

// How many messages to remember per contact
const MAX_MESSAGES = 10;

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

    // Filter unwanted messages
    if (message.from === 'status@broadcast') return;
    if (message.from.includes('@g.us')) return;
    if (message.from.includes('@newsletter')) return;

    const sender = message.from;
    const text = message.body;

    console.log('Message from:', sender);
    console.log('Message:', text);

    // If this contact has no history yet, create empty array
    if (!conversations[sender]) {
        conversations[sender] = [];
    }

    // Add friend's message to their history
    conversations[sender].push({
        role: 'user',
        content: text
    });

    // Keep only last MAX_MESSAGES messages
    if (conversations[sender].length > MAX_MESSAGES) {
        conversations[sender].shift();
    }

    try {
        // Send full conversation history to AI
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: MY_STYLE },
                ...conversations[sender]
            ]
        });

        // Get AI reply
        const reply = response.choices[0].message.content;
        console.log('AI Reply:', reply);

        // Save AI reply to history too
        conversations[sender].push({
            role: 'assistant',
            content: reply
        });

        // Keep history limited
        if (conversations[sender].length > MAX_MESSAGES) {
            conversations[sender].shift();
        }

        // Send reply on WhatsApp
        message.reply(reply);

    } catch (error) {
        console.log('Error:', error.message);
    }
});

client.initialize();