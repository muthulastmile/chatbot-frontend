interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

interface ChatSession {
  id: string;
  userId: string;
  messages: ChatMessage[];
  createdAt: string;
}

// In-memory storage (in production, you'd use a database)
const chatSessions = new Map<string, ChatSession>();

export function createChatSession(userId: string, initialMessage: string): ChatSession {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const session: ChatSession = {
    id: sessionId,
    userId,
    messages: [],
    createdAt: new Date().toISOString()
  };
  
  chatSessions.set(sessionId, session);
  return session;
}

export function getChatSession(sessionId: string): ChatSession | null {
  return chatSessions.get(sessionId) || null;
}

export function addMessageToSession(sessionId: string, message: ChatMessage): void {
  const session = chatSessions.get(sessionId);
  if (session) {
    session.messages.push(message);
  }
}

export function getAllSessionsForUser(userId: string): ChatSession[] {
  return Array.from(chatSessions.values()).filter(session => session.userId === userId);
} 