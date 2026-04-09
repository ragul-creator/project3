import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { toast } from 'react-hot-toast';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          toast.error('Session expired. Please login again.');
        } else if (error.response?.status === 403) {
          toast.error('Access denied. Insufficient permissions.');
        } else if (error.response?.status >= 500) {
          toast.error('Server error. Please try again later.');
        } else if (error.response?.data?.error) {
          toast.error(error.response.data.error);
        } else if (error.code === 'ECONNABORTED') {
          toast.error('Request timeout. Please check your connection.');
        } else {
          toast.error('An unexpected error occurred.');
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(credentials: { email: string; password: string }) {
    const response = await this.api.post('/auth/login', credentials);
    return response.data;
  }

  async register(userData: any) {
    const response = await this.api.post('/auth/register', userData);
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.api.get('/auth/me');
    return response.data;
  }

  async logout() {
    const response = await this.api.post('/auth/logout');
    return response.data;
  }

  // Application endpoints
  async getApplications(params?: any) {
    const response = await this.api.get('/applications', { params });
    return response.data;
  }

  async getApplication(id: string) {
    const response = await this.api.get(`/applications/${id}`);
    return response.data;
  }

  async createApplication(applicationData: any) {
    const response = await this.api.post('/applications', applicationData);
    return response.data;
  }

  async updateApplicationStatus(id: string, statusData: any) {
    const response = await this.api.put(`/applications/${id}/status`, statusData);
    return response.data;
  }

  async makeDecision(id: string, decisionData: any) {
    const response = await this.api.post(`/applications/${id}/decision`, decisionData);
    return response.data;
  }

  async addNote(id: string, noteData: { content: string }) {
    const response = await this.api.post(`/applications/${id}/notes`, noteData);
    return response.data;
  }

  async assignApplication(id: string, officerId: string) {
    const response = await this.api.put(`/applications/${id}/assign`, { officerId });
    return response.data;
  }

  // Document endpoints
  async uploadDocument(formData: FormData) {
    const response = await this.api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getDocument(id: string) {
    const response = await this.api.get(`/documents/${id}`);
    return response.data;
  }

  async getApplicationDocuments(applicationId: string) {
    const response = await this.api.get(`/documents/application/${applicationId}`);
    return response.data;
  }

  async verifyDocument(id: string, verificationData: any) {
    const response = await this.api.put(`/documents/${id}/verify`, verificationData);
    return response.data;
  }

  async deleteDocument(id: string) {
    const response = await this.api.delete(`/documents/${id}`);
    return response.data;
  }

  async downloadDocument(id: string) {
    const response = await this.api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    });
    return response;
  }

  // User endpoints
  async getUsers(params?: any) {
    const response = await this.api.get('/users', { params });
    return response.data;
  }

  async getUserProfile() {
    const response = await this.api.get('/users/profile');
    return response.data;
  }

  async updateUserProfile(profileData: any) {
    const response = await this.api.put('/users/profile', profileData);
    return response.data;
  }

  async getLoanOfficers(department?: string) {
    const response = await this.api.get('/users/officers', {
      params: { department },
    });
    return response.data;
  }

  async createUser(userData: any) {
    const response = await this.api.post('/users', userData);
    return response.data;
  }

  async updateUser(id: string, userData: any) {
    const response = await this.api.put(`/users/${id}`, userData);
    return response.data;
  }

  async deactivateUser(id: string) {
    const response = await this.api.delete(`/users/${id}`);
    return response.data;
  }

  async getUserStats(id: string) {
    const response = await this.api.get(`/users/${id}/stats`);
    return response.data;
  }

  // Health check
  async healthCheck() {
    const response = await this.api.get('/health');
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;
