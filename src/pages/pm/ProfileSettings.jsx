import { useState } from 'react';
import { User, Mail, Briefcase, Camera, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABELS } from '../../config/constants';

export default function PMProfileSettings() {
  const { user, updateUserProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Name is required.'); return; }
    updateUserProfile({ name: form.name, avatarUrl: form.avatarUrl });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information</p>
      </div>

      <div className="max-w-2xl space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
              {form.avatarUrl ? (
                <img src={form.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                (form.name || 'U')[0].toUpperCase()
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{user?.name}</h2>
              <p className="text-sm text-gray-500">{user?.email}</p>
              <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">
                <Briefcase size={11} />
                {ROLE_LABELS[user?.role]}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                <AlertCircle size={14} /> {error}
              </div>
            )}
            {saved && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
                <Check size={14} /> Profile updated successfully!
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                <User size={14} className="inline mr-1" /> Display Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                <Mail size={14} className="inline mr-1" /> Email Address
              </label>
              <input
                type="email"
                value={user?.email}
                disabled
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-400 mt-1">Email cannot be changed from the portal</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                <Camera size={14} className="inline mr-1" /> Profile Picture URL
              </label>
              <input
                type="url"
                value={form.avatarUrl}
                onChange={(e) => setForm((f) => ({ ...f, avatarUrl: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>

        {/* Permissions */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Account Permissions</h3>
          <div className="space-y-2">
            {[
              'View and edit all change orders',
              'View and edit all projects',
              'Update checklist completion status',
              'Edit project details',
            ].map((perm) => (
              <div key={perm} className="flex items-center gap-2 text-sm text-gray-600">
                <Check size={14} className="text-green-500 flex-shrink-0" />
                {perm}
              </div>
            ))}
            {['Access to Lead Pipeline', 'Delete records', 'Manage client accounts'].map((perm) => (
              <div key={perm} className="flex items-center gap-2 text-sm text-gray-400 line-through">
                <Check size={14} className="text-gray-300 flex-shrink-0" />
                {perm}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
