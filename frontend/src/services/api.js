import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// File upload helper
export const uploadFile = async (file, caseId, description = '', onProgress = () => {}) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('caseId', caseId);
  if (description) {
    formData.append('description', description);
  }

  const response = await api.post('/attachments/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress: (progressEvent) => {
      const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
      onProgress(percentCompleted);
    }
  });

  return response.data;
};

// Source tags
export const fetchSourceTags = async () => {
  const response = await api.get('/source-tags');
  return response.data.tags;
};

// Timeline
export const fetchTimeline = async (caseId, filters = {}) => {
  const params = new URLSearchParams(filters);
  const response = await api.get(`/timeline/case/${caseId}?${params}`);
  return response.data.timeline;
};

export const fetchTimelineSummary = async (caseId) => {
  const response = await api.get(`/timeline/case/${caseId}/summary`);
  return response.data.summary;
};

// Reports
export const generateReport = async (caseId, reportType = 'full') => {
  const response = await api.post(`/reports/generate/${caseId}`, { reportType });
  return response.data;
};

export const fetchReports = async (caseId) => {
  const response = await api.get(`/reports/case/${caseId}`);
  return response.data.reports;
};
