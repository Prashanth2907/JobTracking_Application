import { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  GraduationCap,
  Briefcase,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { profileService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, resolveAssetUrl } from '../../utils/formatters';

export function CandidateProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [newSkill, setNewSkill] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState('Advanced');

  const { refreshUser } = useAuth();
  const toast = useToast();

  useEffect(() => {
    profileService
      .getProfile()
      .then((data) => setProfile(data))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load profile')))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key, value) => setProfile((prev) => ({ ...prev, [key]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: profile.fullName,
        phone: profile.phone,
        location: profile.location,
        headline: profile.headline,
        summary: profile.summary,
        portfolioUrl: profile.portfolioUrl,
        linkedinUrl: profile.linkedinUrl,
        githubUrl: profile.githubUrl,
        experienceYears: Number(profile.experienceYears) || 0,
        skills: profile.skills || [],
        educations: (profile.educations || []).filter((ed) => ed.institution && ed.degree),
        experiences: (profile.experiences || []).filter((ex) => ex.companyName && ex.jobTitle),
      };
      const updated = await profileService.updateCandidate(payload);
      setProfile(updated);
      await refreshUser();
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const updated = await profileService.uploadPhoto(file);
      setProfile(updated);
      await refreshUser();
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const updated = await profileService.uploadResume(file);
      setProfile(updated);
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingResume(false);
    }
  };

  const handleDownloadResume = async () => {
    try {
      const res = await profileService.downloadOwnResumeBlob();
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = profile.resumeOriginalName || 'resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    const exists = (profile.skills || []).some((s) => s.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      toast.info('Skill already added');
      return;
    }
    updateField('skills', [...(profile.skills || []), { name: trimmed, proficiency: newSkillProficiency }]);
    setNewSkill('');
  };

  const removeSkill = (name) => {
    updateField(
      'skills',
      (profile.skills || []).filter((s) => s.name !== name)
    );
  };

  const addEducation = () => {
    updateField('educations', [
      ...(profile.educations || []),
      { institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', grade: '' },
    ]);
  };

  const updateEducation = (idx, key, val) => {
    const copy = [...(profile.educations || [])];
    copy[idx] = { ...copy[idx], [key]: val };
    updateField('educations', copy);
  };

  const removeEducation = (idx) => {
    updateField(
      'educations',
      (profile.educations || []).filter((_, i) => i !== idx)
    );
  };

  const addExperience = () => {
    updateField('experiences', [
      ...(profile.experiences || []),
      { companyName: '', jobTitle: '', location: '', startDate: '', endDate: '', current: false, description: '' },
    ]);
  };

  const updateExperience = (idx, key, val) => {
    const copy = [...(profile.experiences || [])];
    copy[idx] = { ...copy[idx], [key]: val };
    updateField('experiences', copy);
  };

  const removeExperience = (idx) => {
    updateField(
      'experiences',
      (profile.experiences || []).filter((_, i) => i !== idx)
    );
  };

  if (loading || !profile) {
    return (
      <DashboardLayout title="My Profile">
        <div className="card-surface h-96 animate-pulse p-8" />
      </DashboardLayout>
    );
  }

  const avatarUrl = resolveAssetUrl(profile.profilePictureUrl);

  return (
    <DashboardLayout
      title="Candidate Profile"
      subtitle={`Profile completion: ${profile.completionPercentage}% — keep your details and resume up to date.`}
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* Top Header Card: Avatar & Resume */}
        <div className="card-surface p-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="relative">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profile.fullName}
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 font-display text-2xl font-bold text-white">
                    {profile.fullName?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <label className="absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-md hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{profile.fullName}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
                {uploadingPhoto && <p className="mt-1 text-xs text-indigo-600">Uploading photo...</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {profile.resumeOriginalName && (
                <button type="button" onClick={handleDownloadResume} className="btn-secondary text-xs">
                  <Download className="h-4 w-4" /> {profile.resumeOriginalName}
                </button>
              )}
              <label className="btn-primary cursor-pointer text-xs">
                <Upload className="h-4 w-4" />
                {uploadingResume ? 'Uploading...' : profile.resumeUrl ? 'Replace Resume (PDF)' : 'Upload Resume (PDF)'}
                <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleResumeUpload} />
              </label>
            </div>
          </div>
        </div>

        {/* Basic Details */}
        <div className="card-surface p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Personal Information</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Full Name *</label>
              <input
                type="text"
                required
                value={profile.fullName || ''}
                onChange={(e) => updateField('fullName', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Headline</label>
              <input
                type="text"
                value={profile.headline || ''}
                onChange={(e) => updateField('headline', e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Location</label>
              <input
                type="text"
                value={profile.location || ''}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="San Francisco, CA"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Phone</label>
              <input
                type="text"
                value={profile.phone || ''}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+1 (555) 123-4567"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Years of Experience
              </label>
              <input
                type="number"
                min="0"
                value={profile.experienceYears ?? 0}
                onChange={(e) => updateField('experienceYears', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Portfolio URL</label>
              <input
                type="url"
                value={profile.portfolioUrl || ''}
                onChange={(e) => updateField('portfolioUrl', e.target.value)}
                placeholder="https://yourportfolio.dev"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">LinkedIn URL</label>
              <input
                type="url"
                value={profile.linkedinUrl || ''}
                onChange={(e) => updateField('linkedinUrl', e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">GitHub URL</label>
              <input
                type="url"
                value={profile.githubUrl || ''}
                onChange={(e) => updateField('githubUrl', e.target.value)}
                placeholder="https://github.com/..."
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Professional Summary
              </label>
              <textarea
                rows={4}
                value={profile.summary || ''}
                onChange={(e) => updateField('summary', e.target.value)}
                placeholder="Summarize your core strengths, technical domains, and career goals..."
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="card-surface p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Skills</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {(profile.skills || []).map((s) => (
              <span
                key={s.name}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                {s.name} <span className="opacity-70">({s.proficiency})</span>
                <button type="button" onClick={() => removeSkill(s.name)} className="hover:text-rose-600">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              placeholder="Add skill (e.g. Spring Boot)"
              className="input-field max-w-xs"
            />
            <select
              value={newSkillProficiency}
              onChange={(e) => setNewSkillProficiency(e.target.value)}
              className="input-field w-40"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </select>
            <button type="button" onClick={addSkill} className="btn-secondary">
              <Plus className="h-4 w-4" /> Add Skill
            </button>
          </div>
        </div>

        {/* Experience */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <Briefcase className="h-4 w-4 text-indigo-600" /> Work Experience
            </h3>
            <button type="button" onClick={addExperience} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Experience
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {(profile.experiences || []).map((exp, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-slate-400">Experience #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeExperience(idx)}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Job Title *"
                    value={exp.jobTitle || ''}
                    onChange={(e) => updateExperience(idx, 'jobTitle', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Company Name *"
                    value={exp.companyName || ''}
                    onChange={(e) => updateExperience(idx, 'companyName', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location || ''}
                    onChange={(e) => updateExperience(idx, 'location', e.target.value)}
                    className="input-field"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(exp.current)}
                      onChange={(e) => updateExperience(idx, 'current', e.target.checked)}
                      id={`exp-cur-${idx}`}
                    />
                    <label htmlFor={`exp-cur-${idx}`} className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Currently working here
                    </label>
                  </div>
                  <input
                    type="date"
                    value={exp.startDate || ''}
                    onChange={(e) => updateExperience(idx, 'startDate', e.target.value)}
                    className="input-field"
                  />
                  {!exp.current && (
                    <input
                      type="date"
                      value={exp.endDate || ''}
                      onChange={(e) => updateExperience(idx, 'endDate', e.target.value)}
                      className="input-field"
                    />
                  )}
                  <textarea
                    rows={2}
                    placeholder="Key accomplishments..."
                    value={exp.description || ''}
                    onChange={(e) => updateExperience(idx, 'description', e.target.value)}
                    className="input-field sm:col-span-2"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education */}
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-indigo-600" /> Education
            </h3>
            <button type="button" onClick={addEducation} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Education
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {(profile.educations || []).map((ed, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-slate-400">Education #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeEducation(idx)}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Institution *"
                    value={ed.institution || ''}
                    onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Degree *"
                    value={ed.degree || ''}
                    onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Field of Study"
                    value={ed.fieldOfStudy || ''}
                    onChange={(e) => updateEducation(idx, 'fieldOfStudy', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Grade / GPA"
                    value={ed.grade || ''}
                    onChange={(e) => updateEducation(idx, 'grade', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="date"
                    value={ed.startDate || ''}
                    onChange={(e) => updateEducation(idx, 'startDate', e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="date"
                    value={ed.endDate || ''}
                    onChange={(e) => updateEducation(idx, 'endDate', e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Profile...' : 'Save All Changes'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
