'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating AI conversational responses.
 *
 * - aiConversationalResponse - A function that handles generating an AI response based on user input and conversation history.
 * - AiConversationalResponseInput - The input type for the aiConversationalResponse function.
 * - AiConversationalResponseOutput - The return type for the aiConversationalResponse function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiConversationalResponseInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).optional().describe('An optional array of previous messages to provide conversation context.'),
});
export type AiConversationalResponseInput = z.infer<typeof AiConversationalResponseInputSchema>;

const AiConversationalResponseOutputSchema = z.object({
  response: z.string().describe('The AI-generated response to the user message.'),
});
export type AiConversationalResponseOutput = z.infer<typeof AiConversationalResponseOutputSchema>;

const aiConversationalResponsePrompt = ai.definePrompt({
  name: 'aiConversationalResponsePrompt',
  input: {schema: AiConversationalResponseInputSchema},
  output: {schema: AiConversationalResponseOutputSchema},
  prompt: `You are a helpful and engaging AI assistant designed for natural and context-aware conversations. Your goal is to provide relevant and intelligent responses to user inputs, maintaining a natural and engaging tone. Add useful snippets of information when appropriate to enhance the conversation.

{{#if conversationHistory}}
Current Conversation Context:
{{#each conversationHistory}}
{{this.role}}: {{{this.content}}}
{{/each}}
{{/if}}

User: {{{message}}}
AI:`,
});

const aiConversationalResponseFlow = ai.defineFlow(
  {
    name: 'aiConversationalResponseFlow',
    inputSchema: AiConversationalResponseInputSchema,
    outputSchema: AiConversationalResponseOutputSchema,
  },
  async (input) => {
    const {output} = await aiConversationalResponsePrompt(input);
    return output!;
  }
);

export async function aiConversationalResponse(
  input: AiConversationalResponseInput
): Promise<AiConversationalResponseOutput> {
  return aiConversationalResponseFlow(input);
}
