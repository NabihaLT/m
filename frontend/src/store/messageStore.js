import { create } from 'zustand';
import api from '../services/api';

export const useMessageStore = create((set, get) => ({
  messages: [],
  loading: false,
  error: null,
  sending: false,

  fetchMessages: async (caseId) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/messages/case/${caseId}`);
      set({ messages: response.data.messages, loading: false });
    } catch (error) {
      set({ error: error.response?.data?.error?.message || 'Failed to fetch messages', loading: false });
    }
  },

  sendMessage: async (data) => {
    set({ sending: true });
    try {
      const response = await api.post('/messages', data);
      const newMessage = response.data.message;
      set((state) => ({
        messages: [...state.messages, newMessage],
        sending: false
      }));
      return { success: true, message: newMessage };
    } catch (error) {
      set({ sending: false });
      return { success: false, error: error.response?.data?.error?.message || 'Failed to send message' };
    }
  },

  updateMessage: async (messageId, data) => {
    try {
      const response = await api.put(`/messages/${messageId}`, data);
      const updatedMessage = response.data.message;
      set((state) => ({
        messages: state.messages.map((m) => (m.id === messageId ? updatedMessage : m))
      }));
      return { success: true, message: updatedMessage };
    } catch (error) {
      return { success: false, error: error.response?.data?.error?.message || 'Failed to update message' };
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await api.delete(`/messages/${messageId}`);
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== messageId)
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error?.message || 'Failed to delete message' };
    }
  },

  addLocalMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message]
    }));
  },

  updateLocalMessage: (messageId, updates) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === messageId ? { ...m, ...updates } : m))
    }));
  },

  clearMessages: () => set({ messages: [], error: null })
}));
