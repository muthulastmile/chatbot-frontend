# Simple Chat Feature

This document describes the new simple chat implementation that provides a streamlined chatbot experience integrated with the main chat interface.

## Overview

The simple chat feature provides a basic chatbot interface that:
- Calls an external API endpoint (`https://jbz134huy84cn1-8888.proxy.runpod.net/query2`)
- Manages chat sessions in memory
- Provides a clean, simple UI
- Uses NextAuth for authentication
- **NEW**: Integrates with the main chat interface via model selector

## Files Created/Modified

### New Files:
1. `lib/chat-storage.ts` - In-memory chat session management
2. `app/api/simple-chat/route.ts` - API endpoint for simple chat
3. `components/simple-chat.tsx` - Simple chat UI component
4. `app/simple-chat/page.tsx` - Simple chat page
5. `hooks/use-simple-chat.ts` - Custom hook for simple chat functionality
6. `components/simple-chat-main.tsx` - Main chat component using simple chat
7. `app/test-simple-chat/page.tsx` - Test page for simple chat integration

### Modified Files:
1. `components/app-sidebar.tsx` - Added navigation link to simple chat
2. `lib/ai/models.ts` - Added simple-chat model
3. `lib/ai/entitlements.ts` - Added simple-chat to available models
4. `components/model-selector.tsx` - Enabled model selector dropdown
5. `app/(chat)/chat/[id]/page.tsx` - Added simple chat integration

## How It Works

### API Endpoint (`/api/simple-chat`)
- **Method**: POST
- **Authentication**: Uses NextAuth session
- **Request Body**: 
  ```json
  {
    "message": "User message",
    "sessionId": "optional-session-id"
  }
  ```
- **Response**:
  ```json
  {
    "answer": "Bot response",
    "timestamp": "2025-07-03T18:41:23.000Z",
    "sessionId": "session-id"
  }
  ```

### Chat Storage
- Uses in-memory storage (Map) for chat sessions
- Each session contains:
  - Session ID
  - User ID
  - Array of messages
  - Creation timestamp

### Main Chat Integration
- **Model Selector**: Users can now select "Simple Chat" from the model dropdown
- **Seamless Integration**: When "Simple Chat" is selected, the main chat interface uses the simple chat API
- **Same UI**: Uses the existing chat components (MultimodalInput, Messages, etc.)
- **Session Management**: Maintains chat sessions across the main interface

### UI Features
- Clean, simple chat interface
- Real-time message display
- Loading states
- Error handling
- Responsive design
- Full integration with existing chat components

## Usage

### Method 1: Dedicated Simple Chat Page
1. Navigate to `/simple-chat` in your browser
2. If not authenticated, you'll be redirected to the welcome page
3. Type a message and press "Send"
4. The bot will respond with an answer from the external API

### Method 2: Main Chat Interface (NEW)
1. Navigate to any chat page (e.g., `/chat/[id]`)
2. Click on the model selector in the header
3. Select "Simple Chat" from the dropdown
4. The chat will now use the simple chat API
5. All existing features (file uploads, voting, etc.) work with simple chat

### Method 3: Test Page
1. Navigate to `/test-simple-chat` for a dedicated test environment
2. This page shows the simple chat integration in action

## External API

The simple chat calls the external endpoint:
- **URL**: `https://jbz134huy84cn1-8888.proxy.runpod.net/query2`
- **Method**: POST
- **Body**: `{"question": "user message"}`
- **Response**: The API returns the answer directly or in a response field

## Authentication

The simple chat uses the existing NextAuth authentication system:
- Requires a valid session
- Redirects unauthenticated users to `/welcome`
- Uses the same user management as the main chat

## Session Management

- Chat sessions are stored in memory (not persistent across server restarts)
- Each user can have multiple chat sessions
- Sessions are tied to user IDs for security
- Session IDs are generated automatically

## Error Handling

- Network errors are caught and displayed to the user
- Authentication errors redirect to login
- API errors show a user-friendly error message
- Abort controller for request cancellation

## Technical Implementation

### Custom Hook (`useSimpleChat`)
- Mimics the `useChat` interface from `@ai-sdk/react`
- Handles API calls to `/api/simple-chat`
- Manages message state and session IDs
- Provides abort functionality for request cancellation

### Type Safety
- Uses TypeScript with proper type definitions
- Compatible with existing chat components
- Type assertions used where necessary for compatibility

## Future Improvements

- Persistent storage (database) for chat sessions
- Message history across sessions
- File upload support
- Streaming responses
- Better error handling and retry logic
- Integration with existing chat history
- Persistent model selection preference 