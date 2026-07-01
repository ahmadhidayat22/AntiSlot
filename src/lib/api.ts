const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:5000/api';

// Get token from localStorage
const getToken = () => localStorage.getItem('token');

// API request helper
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const token = getToken();

    const config: RequestInit = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers,
        },
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
};

// Auth API
export const authApi = {
    login: (email: string, password: string) =>
        apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        }),

    register: (name: string, email: string, password: string, confirmPassword: string) =>
        apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, confirmPassword }),
        }),

    getMe: () => apiRequest('/auth/me'),

    logout: () => apiRequest('/auth/logout', { method: 'POST' }),

    toggleAutoPilot: () => apiRequest('/auth/autopilot', { method: 'PATCH' }),
};

// Stats API
export const statsApi = {
    getStats: () => apiRequest('/stats'),
    getTimeline: (days = 7) => apiRequest(`/stats/timeline?days=${days}`),
};

// Detections API
export const detectionsApi = {
    getAll: (page = 1, limit = 10, status?: string) => {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (status) params.append('status', status);
        return apiRequest(`/detections?${params}`);
    },

    getOne: (id: number) => apiRequest(`/detections/${id}`),

    update: (id: number, status: 'kept' | 'deleted' | 'banned') =>
        apiRequest(`/detections/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        }),

    delete: (id: number) =>
        apiRequest(`/detections/${id}`, { method: 'DELETE' }),

    bulkUpdate: (ids: number[], status: 'kept' | 'deleted' | 'banned') =>
        apiRequest('/detections/bulk', {
            method: 'PATCH',
            body: JSON.stringify({ ids, status }),
        }),
};

// Users API (admin)
export const usersApi = {
    getAll: (page = 1, limit = 10) =>
        apiRequest(`/users?page=${page}&limit=${limit}`),

    getOne: (id: number) => apiRequest(`/users/${id}`),

    update: (id: number, data: { role?: string; name?: string }) =>
        apiRequest(`/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        }),

    delete: (id: number) =>
        apiRequest(`/users/${id}`, { method: 'DELETE' }),
};

// Platforms API
export const platformsApi = {
    getAll: () => apiRequest('/platforms'),

    connectYouTube: (data: { channelId: string; channelName: string }) =>
        apiRequest('/platforms/youtube', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    disconnect: (id: number) =>
        apiRequest(`/platforms/${id}`, { method: 'DELETE' }),

    toggle: (id: number) =>
        apiRequest(`/platforms/${id}/toggle`, { method: 'PATCH' }),
};

// Scan API
export const scanApi = {
    analyze: (text: string, metadata?: { videoId?: string; commentId?: string; authorName?: string }) =>
        apiRequest('/stats/scan', {
            method: 'POST',
            body: JSON.stringify({ text, ...metadata }),
        }),

    batchAnalyze: (comments: Array<{ text: string; videoId?: string; commentId?: string; authorName?: string }>) =>
        apiRequest('/stats/scan/batch', {
            method: 'POST',
            body: JSON.stringify({ comments }),
        }),
};

// YouTube API
export const youtubeApi = {
    getAuthUrl: () => apiRequest('/youtube/auth'),

    getChannel: () => apiRequest('/youtube/channel'),

    getVideos: (pageToken?: string, limit = 20) => {
        const params = new URLSearchParams({ limit: String(limit) });
        if (pageToken) params.append('pageToken', pageToken);
        return apiRequest(`/youtube/videos?${params}`);
    },

    getComments: (videoId: string, pageToken?: string, limit = 50) => {
        const params = new URLSearchParams({ limit: String(limit) });
        if (pageToken) params.append('pageToken', pageToken);
        return apiRequest(`/youtube/comments/${videoId}?${params}`);
    },

    getCommentsWithAnalysis: (videoId: string, pageToken?: string, limit = 50) => {
        const params = new URLSearchParams({ limit: String(limit) });
        if (pageToken) params.append('pageToken', pageToken);
        return apiRequest(`/youtube/comments/${videoId}/analyze?${params}`);
    },

    scanVideo: (videoId: string, limit = 200) =>
        apiRequest(`/youtube/scan/${videoId}`, {
            method: 'POST',
            body: JSON.stringify({ limit }),
        }),

    deleteComment: (commentId: string) =>
        apiRequest(`/youtube/comments/${commentId}`, { method: 'DELETE' }),

    markAsSpam: (commentId: string) =>
        apiRequest(`/youtube/comments/${commentId}/spam`, { method: 'POST' }),

    banUser: (commentId: string) =>
        apiRequest(`/youtube/comments/${commentId}/ban`, { method: 'POST' }),
};

// Auth helpers
export const setToken = (token: string) => localStorage.setItem('token', token);
export const removeToken = () => localStorage.removeItem('token');
export const isAuthenticated = () => !!getToken();
