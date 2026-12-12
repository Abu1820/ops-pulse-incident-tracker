const API_BASE = import.meta.env.VITE_API_URL || '/api';

const TOKEN_KEY = 'opspulse_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = payload?.error?.details || null;
    throw error;
  }

  return payload;
}

export const api = {
  auth: {
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/auth/me'),
  },
  incidents: {
    metrics: () => request('/incidents/metrics'),
    list: (params = {}) => {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          query.set(key, String(value).trim());
        }
      }
      const suffix = query.toString() ? `?${query.toString()}` : '';
      return request(`/incidents${suffix}`);
    },
    get: (id) => request(`/incidents/${id}`),
    create: (body) => request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    updateStatus: (id, body) =>
      request(`/incidents/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
    addTimelineNote: (id, message) =>
      request(`/incidents/${id}/timeline`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      }),
    toggleRunbookStep: (id, stepOrder, completed) =>
      request(`/incidents/${id}/runbook-steps`, {
        method: 'PATCH',
        body: JSON.stringify({ stepOrder, completed }),
      }),
    remove: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
  },
  runbooks: {
    list: (params = {}) => {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          query.set(key, String(value).trim());
        }
      }
      const suffix = query.toString() ? `?${query.toString()}` : '';
      return request(`/runbooks${suffix}`);
    },
    create: (body) => request('/runbooks', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/runbooks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id) => request(`/runbooks/${id}`, { method: 'DELETE' }),
  },
};
