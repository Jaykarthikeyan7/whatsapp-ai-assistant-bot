require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const mysql = require('mysql2/promise');
const axios = require('axios');

// Spring Boot API URL
const SPRING_BOOT_URL = 'http://localhost:8080/api/chat';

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

// Get friend type from database
async function getFriendType(sender) {
    const [rows] = await db.execute(
        'SELECT name, type FROM friends WHERE sender = ?',
        [sender]
    );
    if (rows.length > 0) return rows[0];
    return { name: 'Unknown', type: 'unknown' };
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
        // Get friend type
        const friend = await getFriendType(sender);
        console.log('Friend:', friend.name, '| Type:', friend.type);

        // Save friend's message
        await saveMessage(sender, 'user', text);

        // Call Spring Boot API
        const response = await axios.post(SPRING_BOOT_URL, {
            sender: sender,
            message: text,
            friendType: friend.type
        });

        const reply = response.data;
        console.log('AI Reply:', reply);

        // Save AI reply
        await saveMessage(sender, 'assistant', reply);

        // Send reply on WhatsApp
        message.reply(reply);

    } catch (error) {
        console.log('Error:', error.message);
    }
});

async function start() {
    await connectDB();
    client.initialize();
}

start();