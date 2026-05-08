// const { Client, LocalAuth } = require('whatsapp-web.js');
// const qrcode = require('qrcode-terminal');
// const Groq = require('groq-sdk');

// // Your Groq API key
// const groq = new Groq({ apiKey: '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' });



require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
// YOUR TEXTING STYLE — edit this to match how you text!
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
- "bro time enna "
- "gym la irken da"
- "illa da busy"
`;

// Create WhatsApp client
const client = new Client({
    authStrategy: new LocalAuth()
});

// Show QR code
client.on('qr', (qr) => {
    console.log('Scan this QR code with your WhatsApp:');
    qrcode.generate(qr, { small: true });
});

// When connected
client.on('ready', () => {
    console.log('WhatsApp connected! Bot is running...');
});

// When message comes in
client.on('message', async (message) => {

    // Filter out unwanted messages
    if (message.from === 'status@broadcast') return;
    if (message.from.includes('@g.us')) return;
    if (message.from.includes('@newsletter')) return;

    console.log('Message from:', message.from);
    console.log('Message:', message.body);

    try {
        // Send to Groq AI
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: MY_STYLE },
                { role: 'user', content: message.body }
            ]
        });

        // Get AI reply
        const reply = response.choices[0].message.content;
        console.log('AI Reply:', reply);

        // Send reply on WhatsApp
        message.reply(reply);

    } catch (error) {
        console.log('Error:', error.message);
    }
});

// Start
client.initialize();