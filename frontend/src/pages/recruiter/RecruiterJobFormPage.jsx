import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { jobService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

export function RecruiterJobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    companyName: user?.companyName || '',
    location: '',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    experienceLevel: 'MID',
    category: 'Software Engineering',
    salaryMin: '',
    salaryMax: '',
    salaryCurrency: 'USD',
    requiredSkills: [],
    description: '',
    responsibilities: '',
    requirements: '',
    applicationDeadline: '',
    active: true,
  });
  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    jobService
      .getById(id)
      .then((job) => {
        setForm({
          title: job.title || '',
          companyName: job.companyName || '',
          location: job.location || '',
          workMode: job.workMode || 'HYBRID',
          employmentType: job.employmentType || 'FULL_TIME',
          experienceLevel: job.experienceLevel || 'MID',
          category: job.category || 'Software Engineering',
          salaryMin: job.salaryMin ?? '',
          salaryMax: job.salaryMax ?? '',
          salaryCurrency: job.salaryCurrency || 'USD',
          requiredSkills: job.requiredSkills || [],
          description: job.description || '',
          responsibilities: job.responsibilities || '',
          requirements: job.requirements || '',
          applicationDeadline: job.applicationDeadline || '',
          active: job.active,
        });
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load job details'));
        navigate('/recruiter/jobs');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!form.requiredSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      updateField('requiredSkills', [...form.requiredSkills, trimmed]);
    }
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    updateField(
      'requiredSkills',
      form.requiredSkills.filter((s) => s !== skill)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.salaryMin && form.salaryMax && Number(form.salaryMin) > Number(form.salaryMax)) {
      toast.error('Minimum salary cannot exceed maximum salary');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        applicationDeadline: form.applicationDeadline || null,
      };
      if (isEdit) {
        await jobService.update(id, payload);
        toast.success('Job listing updated!');
      } else {
        await jobService.create(payload);
        toast.success('Job listing published!');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title={isEdit ? 'Edit Job' : 'Post a Job'}>
        <div className="card-surface h-96 animate-pulse p-8" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={isEdit ? 'Edit Job Listing' : 'Post a New Job'}
      subtitle="Provide clear role expectations, required skills, and transparent compensation."
    >
      <Link
        to="/recruiter/jobs"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Manage Jobs
      </Link>

      <form onSubmit={handleSubmit} className="card-surface space-y-6 p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Job Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Senior Java & React Engineer"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Company Name
            </label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="Company name"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Location *
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="San Francisco, CA or Remote"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Work Mode *
            </label>
            <select
              value={form.workMode}
              onChange={(e) => updateField('workMode', e.target.value)}
              className="input-field"
            >
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">Onsite</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Employment Type *
            </label>
            <select
              value={form.employmentType}
              onChange={(e) => updateField('employmentType', e.target.value)}
              className="input-field"
            >
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="FREELANCE">Freelance</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Experience Level *
            </label>
            <select
              value={form.experienceLevel}
              onChange={(e) => updateField('experienceLevel', e.target.value)}
              className="input-field"
            >
              <option value="ENTRY">Entry Level</option>
              <option value="MID">Mid Level</option>
              <option value="SENIOR">Senior Level</option>
              <option value="LEAD">Lead / Staff</option>
              <option value="EXECUTIVE">Executive</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="input-field"
            >
              <option value="Software Engineering">Software Engineering</option>
              <option value="Frontend & UI">Frontend & UI</option>
              <option value="Backend & Cloud">Backend & Cloud</option>
              <option value="Data & AI">Data & AI</option>
              <option value="DevOps & SRE">DevOps & SRE</option>
              <option value="Cybersecurity">Cybersecurity</option>
              <option value="Product & Design">Product & Design</option>
              <option value="Mobile Development">Mobile Development</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Salary Min (Annual)
            </label>
            <input
              type="number"
              min="0"
              value={form.salaryMin}
              onChange={(e) => updateField('salaryMin', e.target.value)}
              placeholder="120000"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Salary Max (Annual)
            </label>
            <input
              type="number"
              min="0"
              value={form.salaryMax}
              onChange={(e) => updateField('salaryMax', e.target.value)}
              placeholder="160000"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Application Deadline
            </label>
            <input
              type="date"
              value={form.applicationDeadline}
              onChange={(e) => updateField('applicationDeadline', e.target.value)}
              className="input-field"
            />
          </div>

          <div className="flex items-center gap-3 pt-6">
            <input
              id="job-active"
              type="checkbox"
              checked={form.active}
              onChange={(e) => updateField('active', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="job-active" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Publish immediately (Active listing)
            </label>
          </div>

          {/* Skills */}
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Required Skills
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {form.requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  {sk}
                  <button type="button" onClick={() => removeSkill(sk)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="Type skill & press Add (e.g. Spring Boot)"
                className="input-field max-w-sm"
              />
              <button type="button" onClick={addSkill} className="btn-secondary">
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Job Description *
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the team, mission, and role impact..."
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Responsibilities (One per line)
            </label>
            <textarea
              rows={4}
              value={form.responsibilities}
              onChange={(e) => updateField('responsibilities', e.target.value)}
              placeholder="Design scalable REST APIs&#10;Collaborate with cross-functional teams"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Requirements (One per line)
            </label>
            <textarea
              rows={4}
              value={form.requirements}
              onChange={(e) => updateField('requirements', e.target.value)}
              placeholder="3+ years with Java 17 and Spring Boot&#10;Strong MySQL optimization skills"
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <Link to="/recruiter/jobs" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Update Listing' : 'Publish Job'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
