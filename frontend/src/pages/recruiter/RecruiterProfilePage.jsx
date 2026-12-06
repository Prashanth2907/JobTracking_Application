import { useEffect, useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { profileService } from '../../services/jobTrackServices';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, resolveAssetUrl } from '../../utils/formatters';

export function RecruiterProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const { refreshUser } = useAuth();
  const toast = useToast();

  useEffect(() => {
    profileService
      .getProfile()
      .then(setProfile)
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load company profile')))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key, val) => setProfile((prev) => ({ ...prev, [key]: val }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await profileService.updateRecruiter({
        fullName: profile.fullName,
        companyName: profile.companyName,
        companyDescription: profile.companyDescription,
        website: profile.website,
        industry: profile.industry,
        companyLocation: profile.companyLocation,
        companySize: profile.companySize,
      });
      setProfile(updated);
      await refreshUser();
      toast.success('Company profile updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const updated = await profileService.uploadPhoto(file);
      setProfile(updated);
      await refreshUser();
      toast.success('Company logo updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading || !profile) {
    return (
      <DashboardLayout title="Company Profile">
        <div className="card-surface h-80 animate-pulse p-8" />
      </DashboardLayout>
    );
  }

  const logoUrl = resolveAssetUrl(profile.companyLogoUrl);

  return (
    <DashboardLayout
      title="Company Profile"
      subtitle="Showcase your employer brand, company story, and headquarters details."
    >
      <form onSubmit={handleSave} className="space-y-6">
        <div className="card-surface flex flex-wrap items-center justify-between gap-6 p-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={profile.companyName}
                  className="h-20 w-20 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 font-display text-2xl font-bold text-white">
                  {(profile.companyName || 'JT').slice(0, 2).toUpperCase()}
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-md hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400">
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} />
              </label>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {profile.companyName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
              {uploadingLogo && <p className="mt-1 text-xs text-indigo-600">Uploading logo...</p>}
            </div>
          </div>
        </div>

        <div className="card-surface grid gap-5 p-6 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Recruiter Name *
            </label>
            <input
              type="text"
              required
              value={profile.fullName || ''}
              onChange={(e) => updateField('fullName', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Company Name *
            </label>
            <input
              type="text"
              required
              value={profile.companyName || ''}
              onChange={(e) => updateField('companyName', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Industry</label>
            <input
              type="text"
              value={profile.industry || ''}
              onChange={(e) => updateField('industry', e.target.value)}
              placeholder="e.g. Cloud & Infrastructure"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Company Location
            </label>
            <input
              type="text"
              value={profile.companyLocation || ''}
              onChange={(e) => updateField('companyLocation', e.target.value)}
              placeholder="San Francisco, CA"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">Website</label>
            <input
              type="url"
              value={profile.website || ''}
              onChange={(e) => updateField('website', e.target.value)}
              placeholder="https://company.com"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Company Size
            </label>
            <input
              type="text"
              value={profile.companySize || ''}
              onChange={(e) => updateField('companySize', e.target.value)}
              placeholder="e.g. 100-250 employees"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Company Description
            </label>
            <textarea
              rows={4}
              value={profile.companyDescription || ''}
              onChange={(e) => updateField('companyDescription', e.target.value)}
              placeholder="Describe your company's mission, culture, and engineering practices..."
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
