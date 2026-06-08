// Chat Widget for Bujis Babkas AI Agent
class ChatWidget {
  constructor() {
    this.userId = this.getOrCreateUserId();
    this.isOpen = false;
    this.messages = [];
    this.init();
  }

  getOrCreateUserId() {
    let userId = localStorage.getItem('chat_user_id');
    if (!userId) {
      userId = 'user_' + Date.now();
      localStorage.setItem('chat_user_id', userId);
    }
    return userId;
  }

  init() {
    this.createWidget();
    this.attachEventListeners();
  }

  createWidget() {
    const widget = document.createElement('div');
    widget.id = 'chat-widget';
    widget.innerHTML = `
      <div id="chat-widget-header">
        <h3>🤖 Bujis Babkas Agent</h3>
        <button id="chat-close-btn">✕</button>
      </div>
      <div id="chat-messages"></div>
      <div id="chat-input-area">
        <input type="text" id="chat-input" placeholder="Ask me about our bakery...">
        <button id="chat-send-btn">Send</button>
      </div>
      <div id="chat-footer">
        <small><button id="export-btn">📤 Export to Telegram</button></small>
      </div>
    `;

    const toggle = document.createElement('button');
    toggle.id = 'chat-toggle-btn';
    toggle.innerHTML = '💬';
    toggle.title = 'Open Chat';

    document.body.appendChild(toggle);
    document.body.appendChild(widget);

    this.addStyles();
  }

  addStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
      #chat-toggle-btn {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: #8B4513;
        color: white;
        border: none;
        font-size: 24px;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 999;
        transition: transform 0.3s;
      }

      #chat-toggle-btn:hover {
        transform: scale(1.1);
      }

      #chat-widget {
        position: fixed;
        bottom: 100px;
        right: 20px;
        width: 350px;
        height: 500px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
        z-index: 999;
        display: none;
        flex-direction: column;
        font-family: Arial, sans-serif;
      }

      #chat-widget.open {
        display: flex;
      }

      #chat-widget-header {
        background: #8B4513;
        color: white;
        padding: 15px;
        border-radius: 12px 12px 0 0;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      #chat-widget-header h3 {
        margin: 0;
        font-size: 16px;
      }

      #chat-close-btn {
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
      }

      #chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 15px;
        background: #f9f9f9;
      }

      .chat-message {
        margin-bottom: 12px;
        display: flex;
        gap: 8px;
      }

      .chat-message.user {
        justify-content: flex-end;
      }

      .chat-message.bot {
        justify-content: flex-start;
      }

      .chat-bubble {
        max-width: 70%;
        padding: 10px 12px;
        border-radius: 8px;
        font-size: 14px;
        line-height: 1.4;
      }

      .chat-message.user .chat-bubble {
        background: #8B4513;
        color: white;
      }

      .chat-message.bot .chat-bubble {
        background: #e0e0e0;
        color: #333;
      }

      #chat-input-area {
        display: flex;
        padding: 12px;
        gap: 8px;
        border-top: 1px solid #ddd;
      }

      #chat-input {
        flex: 1;
        padding: 8px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
      }

      #chat-send-btn {
        padding: 8px 16px;
        background: #8B4513;
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-weight: bold;
      }

      #chat-send-btn:hover {
        background: #6b3410;
      }

      #chat-footer {
        padding: 8px 12px;
        text-align: center;
        border-top: 1px solid #ddd;
        background: #f9f9f9;
      }

      #export-btn {
        background: none;
        border: 1px solid #8B4513;
        color: #8B4513;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
      }

      #export-btn:hover {
        background: #f0f0f0;
      }
    `;
    document.head.appendChild(style);
  }

  attachEventListeners() {
    const toggle = document.getElementById('chat-toggle-btn');
    const closeBtn = document.getElementById('chat-close-btn');
    const sendBtn = document.getElementById('chat-send-btn');
    const input = document.getElementById('chat-input');
    const exportBtn = document.getElementById('export-btn');

    toggle.addEventListener('click', () => this.toggleChat());
    closeBtn.addEventListener('click', () => this.toggleChat());
    sendBtn.addEventListener('click', () => this.sendMessage());
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
    exportBtn.addEventListener('click', () => this.exportToTelegram());
  }

  toggleChat() {
    const widget = document.getElementById('chat-widget');
    this.isOpen = !this.isOpen;
    widget.classList.toggle('open');
  }

  async sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();

    if (!message) return;

    this.addMessage('user', message);
    input.value = '';
    input.focus();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId,
          message: message
        })
      });

      const data = await response.json();

      if (response.ok && data.response) {
        this.addMessage('bot', data.response);
      } else {
        console.error('API Error:', data);
        const errorMsg = data.details ? `Error: ${data.details}` : data.error || 'Unknown error';
        this.addMessage('bot', `❌ ${errorMsg}`);
      }
    } catch (error) {
      console.error('Network Error:', error);
      this.addMessage('bot', '❌ Connection error. Is the server running? (npm start)');
    }
  }

  addMessage(role, content) {
    const messagesDiv = document.getElementById('chat-messages');
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${role}`;
    messageEl.innerHTML = `<div class="chat-bubble">${content}</div>`;
    messagesDiv.appendChild(messageEl);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    this.messages.push({ role, content });
  }

  async exportToTelegram() {
    if (!this.messages.length) {
      alert('No conversation to export');
      return;
    }

    try {
      const response = await fetch('/api/export-to-telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId
        })
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Conversation exported to Telegram!\n\nCheck your Telegram inbox for the message.');
      } else if (data.needsRegistration) {
        alert(
          '📱 First time setup required!\n\n' +
          '1. Open Telegram\n' +
          '2. Find @BujisBot\n' +
          '3. Send /start\n\n' +
          'Then come back and click Export again.'
        );
        window.open('https://t.me/bujis_bot', '_blank');
      } else {
        alert('❌ ' + (data.error || 'Export failed'));
      }
    } catch (error) {
      console.error('Error:', error);
      alert('❌ Failed to export conversation. Make sure the server is running.');
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ChatWidget());
} else {
  new ChatWidget();
}
