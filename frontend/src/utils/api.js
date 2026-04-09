import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${API_URL}/api`;

const apiClient = axios.create({
  baseURL: API,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Programs
export const getPrograms = () => apiClient.get('/programs');
export const createProgram = (data) => apiClient.post('/programs', data);
export const updateProgram = (id, data) => apiClient.put(`/programs/${id}`, data);
export const deleteProgram = (id) => apiClient.delete(`/programs/${id}`);

// Modules
export const getModules = (programId) => apiClient.get('/modules', { params: { program_id: programId } });
export const createModule = (data) => apiClient.post('/modules', data);

// Learners
export const getLearners = (params) => apiClient.get('/learners', { params });
export const createLearner = (data) => apiClient.post('/learners', data);
export const getLearner = (id) => apiClient.get(`/learners/${id}`);
export const updateLearnerStatus = (id, status) => apiClient.put(`/learners/${id}/status`, null, { params: { status } });

// Academic Years
export const getAcademicYears = () => apiClient.get('/academic-years');
export const createAcademicYear = (data) => apiClient.post('/academic-years', data);

// Sessions
export const getSessions = (academicYearId) => apiClient.get('/sessions', { params: { academic_year_id: academicYearId } });
export const createSession = (data) => apiClient.post('/sessions', data);

// Grades
export const getGrades = (learnerId, sessionId) => apiClient.get('/grades', { params: { learner_id: learnerId, session_id: sessionId } });
export const createGrade = (data) => apiClient.post('/grades', data);

// Attendance
export const getAttendance = (params) => apiClient.get('/attendance', { params });
export const createAttendance = (data) => apiClient.post('/attendance', data);
export const getAttendanceStatistics = (learnerId, sessionId) => apiClient.get(`/attendance/statistics/${learnerId}`, { params: { session_id: sessionId } });

// Dashboard
export const getDashboardStats = () => apiClient.get('/dashboard/stats');

// File upload
export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

// Transcript
export const generateTranscript = (learnerId, sessionId) => {
  return axios.get(
    `${API}/transcripts/${learnerId}/generate`,
    { 
      params: { session_id: sessionId },
      responseType: 'blob',
      withCredentials: true
    }
  );
};

export default apiClient;