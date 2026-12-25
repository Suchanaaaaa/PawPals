
const API_URL =
  process.env.REACT_APP_API_URL ||
  'https://paw-pals-backend.vercel.app';

export async function apiFetch(endpoint, options = {}) {
  const requestOptions = {
    ...options,
    credentials: 'include',
    headers: {
      ...options.headers
    }
  };

  let response = await fetch(`${API_URL}${endpoint}`, requestOptions);

  // Do not refresh for authentication endpoints
  const excludedEndpoints = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh',
    '/api/auth/logout'
  ];

  if (
    response.status !== 401 ||
    excludedEndpoints.includes(endpoint)
  ) {
    return response;
  }

  // Try to refresh the access token
  const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include'
  });

  if (!refreshResponse.ok) {
    return response;
  }

  // Retry the original request
  response = await fetch(`${API_URL}${endpoint}`, requestOptions);

  return response;
}
