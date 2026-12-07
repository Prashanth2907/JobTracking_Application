import api from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  demoLogin: (role) => api.post('/auth/demo-login', { role }).then((r) => r.data),
  getDemoStatus: () => api.get('/auth/demo-status').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

export const publicService = {
  getLanding: () => api.get('/public/landing').then((r) => r.data),
};

export const jobService = {
  search: (params) => api.get('/jobs', { params }).then((r) => r.data),
  getById: (id) => api.get(`/jobs/${id}`).then((r) => r.data),
  getMyJobs: () => api.get('/jobs/my').then((r) => r.data),
  create: (payload) => api.post('/jobs', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data),
  toggleStatus: (id, active) => api.patch(`/jobs/${id}/status`, { active }).then((r) => r.data),
  remove: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
};

export const applicationService = {
  apply: ({ jobId, coverLetter, resumeFile }) => {
    const formData = new FormData();
    formData.append('jobId', jobId);
    if (coverLetter) formData.append('coverLetter', coverLetter);
    if (resumeFile) formData.append('resume', resumeFile);
    return api
      .post('/applications', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  getMyApplications: () => api.get('/applications/my').then((r) => r.data),
  getJobApplications: (jobId) => api.get(`/jobs/${jobId}/applications`).then((r) => r.data),
  getRecruiterApplications: () => api.get('/applications/recruiter').then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/applications/${id}/status`, payload).then((r) => r.data),
  updateNotes: (id, notes) => api.patch(`/applications/${id}/notes`, { notes }).then((r) => r.data),
  scheduleInterview: (applicationId, payload) =>
    api.post(`/applications/${applicationId}/interviews`, payload).then((r) => r.data),
  getMyInterviews: () => api.get('/interviews/my').then((r) => r.data),
  updateInterviewStatus: (interviewId, status) =>
    api.patch(`/interviews/${interviewId}/status`, { status }).then((r) => r.data),
  downloadResumeBlob: (applicationId) =>
    api.get(`/applications/${applicationId}/resume`, { responseType: 'blob' }),
};

export const savedJobService = {
  save: (jobId) => api.post(`/saved-jobs/${jobId}`).then((r) => r.data),
  remove: (jobId) => api.delete(`/saved-jobs/${jobId}`).then((r) => r.data),
  getAll: () => api.get('/saved-jobs').then((r) => r.data),
};

export const profileService = {
  getProfile: () => api.get('/profile').then((r) => r.data),
  updateCandidate: (payload) => api.put('/profile', payload).then((r) => r.data),
  updateRecruiter: (payload) => api.put('/profile/recruiter', payload).then((r) => r.data),
  uploadResume: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post('/profile/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  uploadPhoto: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post('/profile/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  downloadOwnResumeBlob: () => api.get('/profile/resume/download', { responseType: 'blob' }),
  getApplicantProfile: (candidateId) =>
    api.get(`/profile/candidate/${candidateId}`).then((r) => r.data),
};

export const notificationService = {
  getAll: () => api.get('/notifications').then((r) => r.data),
  getUnreadCount: () => api.get('/notifications/unread-count').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const dashboardService = {
  getCandidateDashboard: () => api.get('/dashboard/candidate').then((r) => r.data),
  getRecruiterDashboard: () => api.get('/dashboard/recruiter').then((r) => r.data),
};

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  getUserById: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  updateUserStatus: (id, payload) => api.patch(`/admin/users/${id}/status`, payload).then((r) => r.data),
  getJobs: (params) => api.get('/admin/jobs', { params }).then((r) => r.data),
  moderateJob: (id, payload) => api.patch(`/admin/jobs/${id}/moderation`, payload).then((r) => r.data),
  toggleJobActive: (id, active) => api.patch(`/admin/jobs/${id}/status`, { active }).then((r) => r.data),
  deleteJob: (id) => api.delete(`/admin/jobs/${id}`).then((r) => r.data),
  getApplications: (params) => api.get('/admin/applications', { params }).then((r) => r.data),
};
