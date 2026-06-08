# AI Agent & Telegram Bot Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   - `.env` file already exists with your API keys
   - Verify `OPENAI_API_KEY` and `TELEGRAM_BOT_TOKEN` are set

3. **Start the server:**
   ```bash
   npm start
   ```
   The server will run on `http://localhost:3000`

## Features

### 🤖 AI Agent on Website
- Chat widget appears in the bottom-right corner of your website
- Users can ask questions about Bujis Babkas
- Powered by OpenAI GPT-4o-mini
- Conversation history is stored per user

### 💬 Telegram Bot Integration
- Chat directly with the bot via Telegram
- Ask questions about the bakery
- Export conversations to file
- Commands:
  - `/start` - Show welcome message
  - `/export` - Export conversation history
  - `/clear` - Clear conversation history

### 📤 Export Conversations
- From website: Click "Export to Telegram" button in chat widget
- From Telegram: Use `/export` command
- Conversations are formatted nicely for easy reading

## API Endpoints

- `POST /api/chat` - Chat with the agent
  ```json
  {
    "userId": "unique_user_id",
    "message": "Your question"
  }
  ```

- `POST /api/export-to-telegram` - Export conversation to Telegram
  ```json
  {
    "userId": "unique_user_id",
    "chatId": "telegram_chat_id"
  }
  ```

- `GET /health` - Server health check

## Telegram Bot Setup

1. Find your bot on Telegram: `@BujisBot` (or your bot name)
2. Send `/start` to initiate conversation
3. Ask any questions about Bujis Babkas
4. Use `/export` to save conversations

## Files Created

- `server.js` - Express server with OpenAI & Telegram integration
- `chat-widget.js` - Frontend chat widget for the website
- `.env` - Environment variables (API keys)
- `package.json` - Node.js dependencies

## Troubleshooting

- **Server won't start:** Check that port 3000 is not in use
- **Telegram bot not responding:** Verify `TELEGRAM_BOT_TOKEN` in `.env`
- **Chat widget not appearing:** Clear browser cache and refresh
- **API errors:** Check console for detailed error messages

## Development

To modify the AI agent's behavior, edit the `BAKERY_CONTEXT` variable in `server.js` to change how the agent responds.

To customize the chat widget appearance, modify the styles in `chat-widget.js`.
