/**
 * @fileOverview Core types for the chat system.
 * This file now serves as a central type definition store.
 */

export type Attachment = {
  name: string;
  type: string;
  url: string; // data URI or URL
};

export type Message = {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  attachments?: Attachment[];
  userId?: string;
};

export type Conversation = {
  id: string;
  title: string;
  userId: string;
  createdAt: any;
  updatedAt: any;
};
