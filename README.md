# WhatsApp AI Assistant Bot 
An AI-powered WhatsApp bot that automatically replies to messages in my own Thanglish texting style.

## Features
- Auto-replies to WhatsApp messages as me
- Replies in Thanglish (Tamil + English)
- Conversation memory (remembers last 10 messages)
- Filters out groups, status updates, newsletters

## Tech Stack
- Node.js
- whatsapp-web.js
- Groq API (Llama 3.3 70B)
- dotenv

## How it works
1. Friend sends WhatsApp message
2. Bot reads the message
3. Sends to Groq AI with my texting style
4. AI replies as me automatically

## Setup
1. Clone the repo
2. Run `npm install`
3. Create `.env` file with your `GROQ_API_KEY`
4. Run `node index.js`
5. Scan QR code with WhatsApp
