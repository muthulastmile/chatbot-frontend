import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { auth } from '@/app/(auth)/auth'
import { addMessageToSession, getChatSession, createChatSession } from '@/lib/chat-storage'

export const dynamic = 'force-dynamic'

const ENDPOINT_URL = 'https://jbz134huy84cn1-8888.proxy.runpod.net/query2'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const user = session.user

    const { message, sessionId } = await request.json()

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Get or create chat session
    let chatSession = sessionId ? getChatSession(sessionId) : null
    if (!chatSession || chatSession.userId !== user.id) {
      chatSession = createChatSession(user.id, message)
    }

    // Add user message to session
    const userMessage = {
      id: `msg_${Date.now()}_user`,
      content: message,
      role: 'user' as const,
      timestamp: new Date().toISOString()
    }
    addMessageToSession(chatSession.id, userMessage)

    // Call your endpoint directly
    const response = await fetch(ENDPOINT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question: message }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()

    // Extract the answer from your endpoint response
    const answer = typeof data === 'string' ? data : data.answer || data.response || JSON.stringify(data)

    // Add assistant message to session
    const assistantMessage = {
      id: `msg_${Date.now()}_assistant`,
      content: answer,
      role: 'assistant' as const,
      timestamp: new Date().toISOString()
    }
    addMessageToSession(chatSession.id, assistantMessage)

    return NextResponse.json({
      answer,
      timestamp: new Date().toISOString(),
      sessionId: chatSession.id
    })

  } catch (error) {
    console.error('Error calling endpoint:', error)
    return NextResponse.json(
      { error: 'Failed to get response from chatbot' },
      { status: 500 }
    )
  }
} 