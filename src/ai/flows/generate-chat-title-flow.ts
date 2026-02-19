'use server';
/**
 * @fileOverview A flow for generating relevant and catchy titles for chat conversations.
 *
 * - generateChatTitle - A function that generates a short, relevant title based on user input.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateChatTitleInputSchema = z.object({
  message: z.string().describe('The first message of the conversation.'),
});
export type GenerateChatTitleInput = z.infer<typeof GenerateChatTitleInputSchema>;

const GenerateChatTitleOutputSchema = z.object({
  title: z.string().describe('A short, catchy, and relevant title for the chat (max 4 words).'),
});
export type GenerateChatTitleOutput = z.infer<typeof GenerateChatTitleOutputSchema>;

const generateChatTitlePrompt = ai.definePrompt({
  name: 'generateChatTitlePrompt',
  input: { schema: GenerateChatTitleInputSchema },
  output: { schema: GenerateChatTitleOutputSchema },
  prompt: `You are a creative assistant that generates short, memorable, and highly relevant titles for chat conversations.

Based on the user's first message provided below, suggest a catchy title that captures the essence of the request. 
- Keep it under 4 words.
- Do not use generic titles like "New Chat" or "Question".
- Make it specific to the topic mentioned.
- Avoid quotes.

User Message: """{{{message}}}"""
Title:`,
});

const generateChatTitleFlow = ai.defineFlow(
  {
    name: 'generateChatTitleFlow',
    inputSchema: GenerateChatTitleInputSchema,
    outputSchema: GenerateChatTitleOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await generateChatTitlePrompt(input);
      if (!output) {
        return { title: 'New Conversation' };
      }
      return output;
    } catch (error: any) {
      // If we hit a quota limit, return a default title instead of failing
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        return { title: 'New Conversation' };
      }
      throw error;
    }
  }
);

export async function generateChatTitle(
  input: GenerateChatTitleInput
): Promise<GenerateChatTitleOutput> {
  return generateChatTitleFlow(input);
}
