require('dotenv').config();
const express = require('express');
const { Telegraf } = require('telegraf');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Log environment variables (masked for security)
console.log('\n========== ENVIRONMENT VARIABLES ==========');
const maskKey = (key) => {
  if (!key || key.length < 8) return '***';
  return key.substring(0, 4) + '...' + key.substring(key.length - 4);
};
console.log('GOOGLE_API_KEY:', maskKey(process.env.GOOGLE_API_KEY));
console.log('TELEGRAM_BOT_TOKEN:', maskKey(process.env.TELEGRAM_BOT_TOKEN));
console.log('==========================================\n');

// Verify environment variables
if (!process.env.GOOGLE_API_KEY) {
  console.error('❌ ERROR: GOOGLE_API_KEY not found in .env file');
  process.exit(1);
}
if (!process.env.TELEGRAM_BOT_TOKEN) {
  console.error('❌ ERROR: TELEGRAM_BOT_TOKEN not found in .env file');
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

// List available models and select first free tier model
let selectedModel = 'gemini-1.5-flash-latest';

async function initializeModel() {
  try {
    console.log('\n[MODELS] Fetching available Gemini models...');
    const axios = require('axios');

    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GOOGLE_API_KEY}`
    );

    const models = response.data.models || [];

    console.log('\n========== AVAILABLE GEMINI MODELS ==========');
    const freeTierModels = [];

    models.forEach(model => {
      const modelName = model.name.split('/').pop();
      const supportedMethods = model.supportedGenerationMethods || [];
      const hasGenerateContent = supportedMethods.includes('generateContent');

      if (hasGenerateContent) {
        console.log(`✅ ${modelName}`);
        if (modelName.includes('flash') || modelName.includes('1.5')) {
          freeTierModels.push(modelName);
        }
      }
    });

    console.log('==========================================\n');

    if (freeTierModels.length > 0) {
      selectedModel = freeTierModels[0];
      console.log(`[MODELS] ✅ Selected model: ${selectedModel}\n`);
    } else if (models.length > 0) {
      const firstModel = models[0].name.split('/').pop();
      selectedModel = firstModel;
      console.log(`[MODELS] ✅ Selected model: ${selectedModel}\n`);
    }
  } catch (error) {
    console.log(`[MODELS] Could not fetch model list: ${error.message}`);
    console.log(`[MODELS] Using default model: ${selectedModel}\n`);
  }
}

initializeModel();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const conversationHistory = new Map();
const TELEGRAM_USERS_FILE = path.join(__dirname, 'telegram_users.json');

// Load telegram users from file
function loadTelegramUsers() {
  try {
    if (fs.existsSync(TELEGRAM_USERS_FILE)) {
      const data = fs.readFileSync(TELEGRAM_USERS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading telegram users:', error.message);
  }
  return {};
}

// Save telegram users to file
function saveTelegramUsers(users) {
  try {
    fs.writeFileSync(TELEGRAM_USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error('Error saving telegram users:', error.message);
  }
}

// Register telegram user
function registerTelegramUser(userId, chatId) {
  const users = loadTelegramUsers();
  users[userId] = {
    chatId: chatId,
    registeredAt: new Date().toISOString()
  };
  saveTelegramUsers(users);
  console.log(`✅ Registered Telegram user ${userId} with chat ID ${chatId}`);
  return chatId;
}

// Get latest registered chat ID
function getLatestChatId() {
  const users = loadTelegramUsers();
  const userIds = Object.keys(users);
  if (userIds.length === 0) return null;

  const latestUser = userIds.reduce((latest, id) => {
    const current = users[id];
    if (!users[latest] || new Date(current.registeredAt) > new Date(users[latest].registeredAt)) {
      return id;
    }
    return latest;
  });

  return users[latestUser].chatId;
}

const BAKERY_CONTEXT = `You are an AI agent for Bujis Babkas, a premium bakery specializing in handcrafted babka cakes.
You help customers with information about our products, orders, pricing, and delivery.
Be friendly, professional, and helpful. Keep responses concise.
Information about Bujis Babkas:
- We specialize in premium handcrafted babka cakes
- We offer custom orders with various flavors and sizes
- We provide free delivery for orders over a certain amount
- We have an admin dashboard for managing orders and pricing
- Our bakery focuses on quality and customer satisfaction`;

async function generateResponse(userId, userMessage, retryCount = 0, maxRetries = 3) {
  try {
    console.log(`\n[CHAT] User ${userId}: ${userMessage.substring(0, 50)}...`);

    const history = conversationHistory.get(userId) || [];

    console.log(`[GEMINI] Calling Google Generative AI API (Attempt ${retryCount + 1}/4)`);
    console.log(`[GEMINI] Using model: ${selectedModel}`);

    const model = genAI.getGenerativeModel({ model: selectedModel });

    const systemPrompt = BAKERY_CONTEXT;
    const fullPrompt = systemPrompt + '\n\n' + userMessage;

    const result = await model.generateContent(fullPrompt);
    const assistantMessage = result.response.text();

    console.log(`[GEMINI] ✅ Response generated successfully`);

    const updatedHistory = [
      ...history,
      { role: 'user', content: userMessage },
      { role: 'assistant', content: assistantMessage }
    ];

    conversationHistory.set(userId, updatedHistory);

    return assistantMessage;
  } catch (error) {
    console.error('\n❌ [GEMINI ERROR]');
    console.error('Error Type:', error.type || error.name);
    console.error('Error Code:', error.code || error.status);
    console.error('Error Message:', error.message);

    // Check if it's a 503 error
    const errorCode = error.status || error.code;
    const errorMessage = error.message || '';
    const is503 = errorCode === 503 || errorMessage.includes('[503') || errorMessage.includes('Service Unavailable');

    if (is503 && retryCount < maxRetries) {
      const retryAttempt = retryCount + 1;
      console.log(`\n[GEMINI] ⚠️  503 Service Unavailable. Retrying in 2 seconds... (Attempt ${retryAttempt + 1}/4)\n`);

      await new Promise(resolve => setTimeout(resolve, 2000));
      return generateResponse(userId, userMessage, retryAttempt, maxRetries);
    }

    console.error('Stack:', error.stack);
    throw error;
  }
}

function formatConversation(userId) {
  const history = conversationHistory.get(userId) || [];
  let formatted = '📝 *Conversation Export - Bujis Babkas Agent*\n\n';

  history.forEach((msg, index) => {
    const role = msg.role === 'user' ? '👤 Customer' : '🤖 Agent';
    formatted += `*${role}:*\n${msg.content}\n\n`;
  });

  return formatted || 'No conversation history';
}

// Telegram bot handlers
bot.start((ctx) => {
  const userId = ctx.from.id;
  const chatId = ctx.chat.id;
  const username = ctx.from.username || 'Unknown';

  console.log(`\n[BOT] /start command from user ${userId} (@${username}) - Chat ID: ${chatId}`);

  try {
    // Register the user
    registerTelegramUser(userId, chatId);
    console.log(`[BOT] ✅ User ${userId} registered successfully`);

    ctx.replyWithMarkdown(
      '👋 Welcome to Bujis Babkas AI Agent!\n\n' +
      'I can help you with:\n' +
      '• Information about our bakery and products\n' +
      '• Pricing and customization options\n' +
      '• Order inquiries\n\n' +
      '*Commands:*\n' +
      '/export - Export conversation to file\n' +
      '/clear - Clear conversation history\n\n' +
      '✅ Your account has been registered for auto-export from the website!\n' +
      'Just click the export button on our site and your conversation will appear here.'
    );
  } catch (error) {
    console.error(`[BOT] ❌ Error in /start handler:`);
    console.error(`[BOT] Error: ${error.message}`);
    ctx.reply('❌ Failed to register. Please try again.');
  }
});

bot.command('export', async (ctx) => {
  const userId = ctx.from.id;
  const conversation = formatConversation(userId);

  await ctx.replyWithMarkdown(conversation);

  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `conversation_${timestamp}.txt`;

  ctx.reply(
    `✅ Conversation exported!\n\nYou can save this message as a reference.`,
    {
      reply_to_message_id: ctx.message.message_id
    }
  );
});

bot.command('clear', (ctx) => {
  const userId = ctx.from.id;
  conversationHistory.delete(userId);
  ctx.reply('🗑️ Conversation history cleared!');
});

bot.on('text', async (ctx) => {
  const userId = ctx.from.id;
  const userMessage = ctx.message.text;

  console.log(`\n[BOT] Received message from user ${userId}: "${userMessage}"`);

  try {
    await ctx.sendChatAction('typing');
    console.log(`[BOT] Generating response for user ${userId}...`);
    const response = await generateResponse(userId, userMessage);
    console.log(`[BOT] ✅ Sending response to user ${userId}`);
    await ctx.reply(response);
  } catch (error) {
    console.error(`\n[BOT] ❌ Error processing message from user ${userId}:`);
    console.error(`[BOT] Error Type: ${error.name}`);
    console.error(`[BOT] Error Code: ${error.code || error.status}`);
    console.error(`[BOT] Error Message: ${error.message}`);
    console.error(`[BOT] Full Error:`, error);

    let errorMessage = '❌ Sorry, something went wrong. Please try again.';
    const errorCode = error.code || error.status;
    const errorMsg = error.message || '';

    if (errorCode === 503 || errorMsg.includes('[503') || errorMsg.includes('Service Unavailable')) {
      errorMessage = '⏳ The AI service is overloaded. We retried 3 times but it\'s still busy. Please try again in a moment.';
      console.error('[BOT] Reason: AI model overloaded after 3 retry attempts');
    }

    console.error(`[BOT] Sending error message to user: ${errorMessage}`);
    await ctx.reply(errorMessage);
  }
});

// API endpoint for website integration
app.post('/api/chat', async (req, res) => {
  try {
    const { userId, message } = req.body;

    if (!userId || !message) {
      return res.status(400).json({ error: 'Missing userId or message' });
    }

    const response = await generateResponse(userId, message);
    res.json({ response });
  } catch (error) {
    console.error('Chat API Error:', error.message);
    console.error('Full error:', error);
    res.status(500).json({
      error: 'Failed to generate response',
      details: error.message
    });
  }
});

app.post('/api/export-to-telegram', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }

    // Get the latest registered chat ID
    const chatId = getLatestChatId();

    if (!chatId) {
      return res.status(400).json({
        error: 'No Telegram chat ID registered. Please send /start to @bujis_bot first.',
        needsRegistration: true
      });
    }

    const conversation = formatConversation(userId);

    console.log(`[TELEGRAM] Exporting conversation for user ${userId} to chat ${chatId}`);

    await bot.telegram.sendMessage(
      chatId,
      conversation,
      { parse_mode: 'Markdown' }
    );

    console.log(`[TELEGRAM] ✅ Conversation exported successfully`);
    res.json({ success: true, message: 'Conversation exported to Telegram' });
  } catch (error) {
    console.error('[TELEGRAM] ❌ Export Error:', error.message);
    res.status(500).json({
      error: 'Failed to export conversation',
      details: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

const PORT = process.env.PORT || 3000;

console.log('\n========== LAUNCHING TELEGRAM BOT ==========');
console.log(`[BOT] Token: ${maskKey(process.env.TELEGRAM_BOT_TOKEN)}`);
console.log(`[BOT] Starting bot initialization...\n`);

// Bot event listeners for debugging
bot.on('error', (error) => {
  console.error('\n❌ [BOT] Bot error occurred:');
  console.error('[BOT] Error Type:', error.name);
  console.error('[BOT] Error Message:', error.message);
});

bot.on('warnings', (warning) => {
  console.warn('\n⚠️  [BOT] Bot warning:', warning);
});

// Launch bot with error handling
console.log('[BOT] Verifying bot token and launching...');

bot.telegram.getMe()
  .then((botInfo) => {
    console.log(`✅ [BOT] Token verified! Connected as @${botInfo.username} (ID: ${botInfo.id})`);
    console.log('[BOT] Starting polling mode...');

    // Launch without awaiting - polling will run in background
    bot.launch({
      polling: {
        interval: 300,
        timeout: 20,
      },
    }).catch((error) => {
      console.error('❌ [BOT] Error during polling:');
      console.error('[BOT]', error.message);
    });

    // Give polling time to start
    setTimeout(() => {
      console.log('✅ [BOT] Telegram bot is now active!');
      console.log('[BOT] Bot is listening for messages...');
      console.log('[BOT] Available commands: /start, /export, /clear');
      console.log('==========================================\n');
    }, 2000);
  })
  .catch((error) => {
    console.error('❌ [BOT] Failed to connect to Telegram!');
    console.error('[BOT] Error Type:', error.name);
    console.error('[BOT] Error Message:', error.message);
    if (error.response) {
      console.error('[BOT] Response Status:', error.response.status);
      try {
        console.error('[BOT] Response:', JSON.stringify(error.response.body || error.response, null, 2));
      } catch (e) {
        console.error('[BOT] Response:', error.response);
      }
    }
    console.error('\n⚠️  Troubleshooting:');
    console.error('1. Check if your TELEGRAM_BOT_TOKEN in .env is correct');
    console.error('2. Verify the token hasn\'t expired or been revoked');
    console.error('3. Ensure you have internet connection');
    console.error('4. Restart the server\n');
  });

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Telegram bot is active`);
  console.log(`==========================================\n`);
});

process.once('SIGINT', () => {
  console.log('\n[BOT] Shutting down bot...');
  bot.stop('SIGINT');
});
process.once('SIGTERM', () => {
  console.log('\n[BOT] Shutting down bot...');
  bot.stop('SIGTERM');
});
