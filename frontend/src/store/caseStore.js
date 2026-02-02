import { create } from 'zustand';
import api from '../services/api';

export const useCaseStore = create((set, get) => ({
  cases: [],
  currentCase: null,
  loading: false,
  error: null,

  fetchCases: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/cases');
      set({ cases: response.data.cases, loading: false });
    } catch (error) {
      set({ error: error.response?.data?.error?.message || 'Failed to fetch cases', loading: false });
    }
  },

  fetchCase: async (caseId) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/cases/${caseId}`);
      set({ currentCase: response.data.case, loading: false });
      return response.data.case;
    } catch (error) {
      set({ error: error.response?.data?.error?.message || 'Failed to fetch case', loading: false });
      return null;
    }
  },

  createCase: async (data) => {
    try {
      const response = await api.post('/cases', data);
      const newCase = response.data.case;
      set((state) => ({ cases: [newCase, ...state.cases] }));
      return { success: true, case: newCase };
    } catch (error) {
      return { success: false, error: error.response?.data?.error?.message || 'Failed to create case' };
    }
  },

  updateCase: async (caseId, data) => {
    try {
      const response = await api.put(`/cases/${caseId}`, data);
      const updatedCase = response.data.case;
      set((state) => ({
        cases: state.cases.map((c) => (c.id === caseId ? updatedCase : c)),
        currentCase: state.currentCase?.id === caseId ? updatedCase : state.currentCase
      }));
      return { success: true, case: updatedCase };
    } catch (error) {
      return { success: false, error: error.response?.data?.error?.message || 'Failed to update case' };
    }
  },

  deleteCase: async (caseId) => {
    try {
      await api.delete(`/cases/${caseId}`);
      set((state) => ({
        cases: state.cases.filter((c) => c.id !== caseId),
        currentCase: state.currentCase?.id === caseId ? null : state.currentCase
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error?.message || 'Failed to delete case' };
    }
  },

  setCurrentCase: (caseData) => set({ currentCase: caseData }),
  clearCurrentCase: () => set({ currentCase: null })
}));
