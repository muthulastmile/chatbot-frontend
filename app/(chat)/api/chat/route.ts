import { appendClientMessage, appendResponseMessages } from "ai";
import { auth, type UserType } from "@/app/(auth)/auth";
import { systemPrompt } from "@/lib/ai/prompts";
import {
  deleteChatById,
  getChatById,
  getMessageCountByUserId,
  getMessagesByChatId,
  saveChat,
  saveMessages,
  updateMessage,
} from "@/lib/db/queries";
import { generateUUID } from "@/lib/utils";
import { generateTitleFromUserMessage } from "../../actions";
import { createDocument } from "@/lib/ai/tools/create-document";
import { updateDocument } from "@/lib/ai/tools/update-document";
import { requestSuggestions } from "@/lib/ai/tools/request-suggestions";
import { getWeather } from "@/lib/ai/tools/get-weather";
import { queryRag } from "@/lib/ai/tools/query-rag";
import { entitlementsByUserType } from "@/lib/ai/entitlements";
import { postRequestBodySchema, type PostRequestBody } from "./schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  let requestBody: PostRequestBody;

  try {
    const json = await request.json();
    requestBody = postRequestBodySchema.parse(json);
  } catch (_) {
    return new Response("Invalid request body", { status: 400 });
  }

  try {
    const { id, message } = requestBody;

    const session = await auth();

    if (!session?.user) {
      return new Response("Unauthorized", { status: 401 });
    }

    const userType: UserType = session.user.type;

    const messageCount = await getMessageCountByUserId({
      id: session.user.id,
      differenceInHours: 24,
    });

    if (messageCount > entitlementsByUserType[userType].maxMessagesPerDay) {
      return new Response(
        "You have exceeded your maximum number of messages for the day! Please try again later.",
        {
          status: 429,
        }
      );
    }

    const chat = await getChatById({ id });

    if (!chat) {
      const title = await generateTitleFromUserMessage({
        message,
      });

      await saveChat({ id, userId: session.user.id, title });
    } else {
      if (chat.userId !== session.user.id) {
        return new Response("Forbidden", { status: 403 });
      }
    }

    const previousMessages = await getMessagesByChatId({ id });

    const messages = appendClientMessage({
      // @ts-expect-error: todo add type conversion from DBMessage[] to UIMessage[]
      messages: previousMessages,
      message,
    });

    // Defer user message save to after streaming for better performance
    const userMessageTimestamp = new Date();
    const assistantMessageTimestamp = new Date(userMessageTimestamp.getTime() + 1); // Ensure assistant message is 1ms later
    
    const saveUserMessage = async () => {
      await saveMessages({
        messages: [
          {
            chatId: id,
            id: message.id,
            role: "user",
            parts: message.parts,
            attachments: message.experimental_attachments ?? [],
            createdAt: userMessageTimestamp,
          },
        ],
      });
    };

    // Create assistant message
    const assistantMessage = {
      id: generateUUID(),
      chatId: id,
      role: "assistant" as const,
      parts: [{ type: "text", text: "" }],
      attachments: [],
      createdAt: assistantMessageTimestamp,
    };

    console.log("💾 Saving assistant message to DB:", assistantMessage);

    // Save both user and assistant messages together for better performance
    await Promise.all([
      saveUserMessage(),
      saveMessages({
        messages: [assistantMessage],
      }),
    ]);

    // Handle simple chat model with RAG endpoint (only model available)
    try {
      // Extract the user's message content
      const userMessageContent = message.parts?.[0]?.text || message.content || "";

      // Call the RAG endpoint with timeout for better performance
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      console.log("🔍 Calling RAG endpoint:", process.env.RAG_ENDPOINT_URL);
      try {
        const response = await fetch(process.env.RAG_ENDPOINT_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: userMessageContent,
            history: previousMessages.map((msg) => ({
              content: (msg.parts as { text: string }[]).map((part) => part.text).join(" "),
              role: msg.role,
            })),
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        let assistantAnswer = "";

        const stream = new ReadableStream({
          async start(c) {
            const reader = response.body!.getReader();

            // Send thinking message
            const thinkingChunk = encoder.encode(
              `data: ${JSON.stringify({
                type: "thinking",
                message: "thinking...",
              })}\n\n`
            );
            c.enqueue(thinkingChunk);

            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                assistantAnswer += chunk;

                // Send text delta
                const textChunk = encoder.encode(
                  `data: ${JSON.stringify({
                    type: "text-delta",
                    textDelta: chunk,
                  })}\n\n`
                );
                c.enqueue(textChunk);
              }

              // Send final message
              const messageChunk = encoder.encode(
                `data: ${JSON.stringify({
                  type: "message",
                  message: {
                    id: assistantMessage.id,
                    role: "assistant",
                    content: assistantAnswer,
                    parts: [{ type: "text", text: assistantAnswer }],
                    createdAt: assistantMessage.createdAt,
                  },
                })}\n\n`
              );
              c.enqueue(messageChunk);

              // Update assistant message in database
              await updateMessage({
                id: assistantMessage.id,
                parts: [{ type: "text", text: assistantAnswer }],
              });

              const doneChunk = encoder.encode(`data: [DONE]\n\n`);
              c.enqueue(doneChunk);
            } catch (streamError) {
              console.error("Error streaming from RAG:", streamError);
              const errorMessage = "Sorry, I encountered an error while processing your request.";
              
              const errorChunk = encoder.encode(
                `data: ${JSON.stringify({
                  type: "text-delta",
                  textDelta: errorMessage,
                })}\n\n`
              );
              c.enqueue(errorChunk);

              await updateMessage({
                id: assistantMessage.id,
                parts: [{ type: "text", text: errorMessage }],
              });

              const doneChunk = encoder.encode(`data: [DONE]\n\n`);
              c.enqueue(doneChunk);
            } finally {
              reader.releaseLock();
              c.close();
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }
    } catch (error) {
      console.error("Error calling RAG endpoint:", error);
      const errorMessage = "Sorry, I encountered an error. Please try again.";

      await updateMessage({
        id: assistantMessage.id,
        parts: [{ type: "text", text: errorMessage }],
      });

      const encoder = new TextEncoder();
      const errorStream = new ReadableStream({
        start(controller) {
          const textChunk = encoder.encode(
            `data: ${JSON.stringify({
              type: "text-delta",
              textDelta: errorMessage,
            })}\n\n`
          );
          controller.enqueue(textChunk);

          const messageChunk = encoder.encode(
            `data: ${JSON.stringify({
              type: "message",
              message: {
                id: assistantMessage.id,
                role: "assistant",
                content: errorMessage,
                parts: [{ type: "text", text: errorMessage }],
                createdAt: assistantMessage.createdAt,
              },
            })}\n\n`
          );
          controller.enqueue(messageChunk);

          const doneChunk = encoder.encode(`data: [DONE]\n\n`);
          controller.enqueue(doneChunk);

          controller.close();
        },
      });

      return new Response(errorStream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }
  } catch (_) {
    return new Response("An error occurred while processing your request!", {
      status: 500,
    });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return new Response("Not Found", { status: 404 });
  }

  const session = await auth();

  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const chat = await getChatById({ id });

    if (chat.userId !== session.user.id) {
      return new Response("Forbidden", { status: 403 });
    }

    const deletedChat = await deleteChatById({ id });

    return Response.json(deletedChat, { status: 200 });
  } catch (error) {
    return new Response("An error occurred while processing your request!", {
      status: 500,
    });
  }
}
