import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '';

const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ────────────────────────────────────────
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  error => Promise.reject(error)
);

// ── Response interceptor: handle 401 auto-refresh ─────────────────────────
api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${BASE_URL}/api/auth/refresh`, { refresh_token: refreshToken });
          localStorage.setItem('access_token', data.access_token);
          localStorage.setItem('refresh_token', data.refresh_token);
          if (original.headers) original.headers.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/';
        }
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ───────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: { full_name: string; email: string; password: string; phone?: string; age?: number; preferred_language?: string; city?: string }) =>
    api.post('/api/auth/register', data),
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  getProfile: () => api.get('/api/auth/profile'),
  updateProfile: (data: object) => api.put('/api/auth/profile', data),
  refresh: (refresh_token: string) => api.post('/api/auth/refresh', { refresh_token }),
};

// ── Symptoms & Awareness ───────────────────────────────────────────────────
export const awarenessAPI = {
  getSymptoms: (severity?: string) => api.get('/api/symptoms', { params: { severity } }),
  getProcedures: () => api.get('/api/procedures'),
  getAwareness: (category?: string) => api.get('/api/awareness', { params: { category } }),
  getPrevention: () => api.get('/api/prevention'),
  getRiskFactors: () => api.get('/api/risk-factors'),
};

// ── Risk Assessment ────────────────────────────────────────────────────────
export const riskAPI = {
  assess: (data: {
    age: number; family_history: boolean; bmi: number;
    smoking: boolean; alcohol: boolean; physical_activity: string; symptoms: string[];
  }) => api.post('/api/risk-assessment', data),
  getHistory: () => api.get('/api/risk-assessment/history'),
  getAssessment: (id: string) => api.get(`/api/risk-assessment/${id}`),
};

// ── MammoGuard Voice AI ─────────────────────────────────────────────────────
export const voiceAPI = {
  // Text chat – optional tts flag triggers ElevenLabs on backend
  chat: (message: string, language = 'en', sessionHistory?: any[], tts = false) =>
    api.post('/api/voice/chat', { message, language, session_history: sessionHistory, tts }),

  // Deepgram STT – send FormData with audio blob
  transcribe: (audioBlob: Blob, language = 'en') => {
    const form = new FormData();
    form.append('audio', audioBlob, 'recording.webm');
    form.append('language', language);
    // DO NOT set Content-Type manually — axios sets it with boundary automatically
    return api.post('/api/voice/transcribe', form);
  },

  // ElevenLabs TTS – returns MP3 blob
  speak: (text: string, voiceId?: string) =>
    api.post('/api/voice/speak', { text, voice_id: voiceId }, { responseType: 'blob' }),

  // Full voice pipeline: audio → STT → LLM → TTS
  voiceChat: (audioBlob: Blob, language = 'en', tts = true) => {
    const form = new FormData();
    // filename extension must match the actual mime so Deepgram accepts it
    const ext = audioBlob.type.includes('ogg') ? 'ogg' : audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
    form.append('audio', audioBlob, `recording.${ext}`);
    form.append('language', language);
    form.append('tts', tts ? 'true' : 'false');
    return api.post('/api/voice/voice-chat', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000,
    });
  },

  getVoices: () => api.get('/api/voice/voices'),
  getHistory: (limit?: number) => api.get('/api/voice/history', { params: { limit } }),
  clearHistory: () => api.delete('/api/voice/history'),
  getProgress: () => api.get('/api/voice/progress'),
  getPersona: () => api.get('/api/voice/persona'),
  getPreferences: () => api.get('/api/voice/preferences'),
  updatePreferences: (data: { communication_style?: string; reminder_preference?: string; voice_preference?: string }) =>
    api.put('/api/voice/preferences', data),
};

// ── Videos ─────────────────────────────────────────────────────────────────
export const videosAPI = {
  getVideos: (category?: string, language?: string) =>
    api.get('/api/videos', { params: { category, language } }),
  getCategories: () => api.get('/api/videos/categories'),
};

// ── Doctors ───────────────────────────────────────────────────────────────
export const doctorsAPI = {
  getDoctors: (params?: { speciality?: string; city?: string; pincode?: string }) =>
    api.get('/api/doctors', { params }),
  getDoctor: (id: string) => api.get(`/api/doctors/${id}`),
};

// ── Symptoms AI ────────────────────────────────────────────────────────────
export const symptomAIAPI = {
  explain: (symptom: string, question: string, language: string = 'en') =>
    api.post('/api/symptoms/explain', { symptom, question, language }),
};

// ── Hospitals ──────────────────────────────────────────────────────────────
export const hospitalsAPI = {
  getHospitals: (params?: { city?: string; pincode?: string; type?: string; service?: string; lat?: number; lon?: number }) =>
    api.get('/api/hospitals', { params }),
  getHospital: (id: string) => api.get(`/api/hospitals/${id}`),
};

// ── Appointments ───────────────────────────────────────────────────────────
export const appointmentsAPI = {
  create: (data: { hospital_id: string; hospital_name: string; appointment_type: string; appointment_date: string; appointment_time: string; doctor_name?: string; notes?: string }) =>
    api.post('/api/appointments', data),
  getAll: (status?: string) => api.get('/api/appointments', { params: { status } }),
  updateStatus: (id: string, status: string) =>
    api.put(`/api/appointments/${id}/status`, { status }),
};

// ── Reminders ──────────────────────────────────────────────────────────────
export const remindersAPI = {
  create: (data: { risk_level: string; appointment_id?: string; message?: string }) =>
    api.post('/api/reminders/create', data),
  getAll: () => api.get('/api/reminders'),
  getByUser: (userId: string) => api.get(`/api/reminders/${userId}`),
};

// ── Follow-Ups ─────────────────────────────────────────────────────────────
export const followupsAPI = {
  create: (data: object) => api.post('/api/followups', data),
  getAll: () => api.get('/api/followups'),
  getByUser: (userId: string) => api.get(`/api/followups/${userId}`),
  update: (id: string, data: object) => api.put(`/api/followups/${id}`, data),
};

// ── Dashboard ──────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getDashboard: (userId: string) => api.get(`/api/dashboard/${userId}`),
  getAnalytics: () => api.get('/api/analytics'),
};

// ── Translations ───────────────────────────────────────────────────────────
export const translationsAPI = {
  get: (language: string) => api.get(`/api/translations/${language}`),
  getAll: () => api.get('/api/translations'),
};

// ── Health ─────────────────────────────────────────────────────────────────
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
