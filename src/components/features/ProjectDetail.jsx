import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Home, User, Mail, Phone, CheckCircle2, Circle,
  Copy, Edit2, AlertCircle, RefreshCw,
} from 'lucide-react';
import {
  fetchRecord, fetchChecklistForProject, updateRecord, toggleChecklistItem,
} from '../../services/airtable';
import ProgressBar from '../ui/ProgressBar';
import LoadingSpinner from '../ui/LoadingSpinner';
import Modal from '../ui/Modal';
import ChangeOrdersTable from './ChangeOrdersTable';
import { CHECKLIST_ITEMS, TOTAL_CHECKLIST_ITEMS, PM_ACCOUNTS } from '../../config/constants';

export default function ProjectDetail({ recordId, canEdit = false, canDelete = false, backPath }) {
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [checklist, setChecklist] = useState([]); // Checklist table records
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingItem, setTogglingItem] = useState('');
  const [copied, setCopied] = useState(false);

  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = useCallback(async () => {
    if (!recordId) return;
    setLoading(true);
    setError('');
    try {
        const proj = await fetchRecord('Projects', recordId);
      setProject(proj);
      const clData = await fetchChecklistForProject(proj.fields['Address']);
      setChecklist(clData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [recordId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingSpinner text="Loading project..." />;
  if (error) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <AlertCircle className="text-red-500" size={40} />
      <p className="text-red-600">{error}</p>
      <button onClick={load} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Retry</button>
    </div>
  );
  if (!project) return null;

  const fields = project.fields;
  const completedItems = fields['Completed Items'] || [];
  const completionPercent = (completedItems.length / TOTAL_CHECKLIST_ITEMS) * 100;

  // Build date map from checklist table
  const dateMap = {};
  checklist.forEach((r) => {
    dateMap[r.fields['Checklist Item']] = r.fields['Completion Date'];
  });

  // Find PM info
  const pmAccount = PM_ACCOUNTS.find(
    (p) => p.name === fields['PM Assigned'] || p.email === fields['PM Assigned']
  );

  const handleToggleItem = async (itemName) => {
    if (!canEdit) return;
    setTogglingItem(itemName);
    try {
      const isCompleted = completedItems.includes(itemName);
      await toggleChecklistItem(project, itemName, !isCompleted);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setTogglingItem('');
    }
  };

  const copyLoginLink = () => {
    const link = `${window.location.origin}/login`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const openEdit = () => {
    setEditForm({
      Address: fields['Address'] || '',
      'Homeowner Name': fields['Homeowner Name'] || '',
      'PM Assigned': fields['PM Assigned'] || '',
      'Client Email': fields['Client Email'] || '',
      'Client Password': fields['Client Password'] || '',
      'Client Phone': fields['Client Phone'] || '',
    });
    setSaveError('');
    setEditModal(true);
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await updateRecord('Projects', recordId, editForm);
      setEditModal(false);
      load();
    } catch (e) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {/* Back button */}
      <button
        onClick={() => navigate(backPath)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-5"
      >
        <ArrowLeft size={16} /> Back to Projects
      </button>

      {/* Section 1: Project Overview */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Home className="text-blue-600" size={20} />
              <h1 className="text-xl font-bold text-gray-900">{fields['Address'] || 'Unknown Address'}</h1>
            </div>
            <p className="text-sm text-gray-500">Project Overview</p>
          </div>
          {canEdit && (
            <button
              onClick={openEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50"
            >
              <Edit2 size={14} /> Edit Project
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <InfoCard icon={User} label="Homeowner" value={fields['Homeowner Name']} />
          <InfoCard icon={User} label="Project Manager" value={fields['PM Assigned']} />
          <InfoCard
            icon={Mail}
            label="Client Email"
            value={fields['Client Email']}
            href={`mailto:${fields['Client Email']}`}
          />
          <InfoCard
            icon={Phone}
            label="Client Phone"
            value={fields['Client Phone']}
            href={`tel:${fields['Client Phone']}`}
          />
          {pmAccount && (
            <InfoCard
              icon={Phone}
              label="PM Phone"
              value={pmAccount.phone || 'See admin'}
            />
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Overall Completion</span>
            <span className="text-sm font-semibold text-gray-900">
              {completedItems.length} / {TOTAL_CHECKLIST_ITEMS} items
            </span>
          </div>
          <ProgressBar percent={completionPercent} size="lg" />
        </div>
      </div>

      {/* Section 2: Construction Progress Checklist */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Construction Progress Checklist</h2>
        <div className="space-y-2">
          {CHECKLIST_ITEMS.map((item, idx) => {
            const isComplete = completedItems.includes(item);
            const date = dateMap[item];
            const isToggling = togglingItem === item;
            return (
              <div
                key={item}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                  isComplete
                    ? 'bg-green-50 border-green-200'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                } ${canEdit ? 'cursor-pointer' : ''}`}
                onClick={() => canEdit && handleToggleItem(item)}
              >
                <div className="flex-shrink-0">
                  {isToggling ? (
                    <span className="w-5 h-5 border-2 border-green-400 border-t-transparent rounded-full animate-spin block" />
                  ) : isComplete ? (
                    <CheckCircle2 className="text-green-500" size={20} />
                  ) : (
                    <Circle className="text-gray-300" size={20} />
                  )}
                </div>
                <span className="text-sm text-gray-500 min-w-[1.5rem] font-mono">{idx + 1}.</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${isComplete ? 'text-green-800' : 'text-gray-700'}`}>
                    {item}
                  </p>
                  {isComplete && date && (
                    <p className="text-xs text-green-600 mt-0.5">Completed: {date}</p>
                  )}
                </div>
                {isComplete && (
                  <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-0.5 rounded-full flex-shrink-0">
                    Done
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {canEdit && (
          <p className="text-xs text-gray-400 mt-3 text-center">Click an item to toggle its completion status</p>
        )}
      </div>

      {/* Section 3: Change Orders */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Change Order Log</h2>
        <ChangeOrdersTable
          filterAddress={fields['Address']}
          canDelete={canDelete}
          canCreate={canEdit}
        />
      </div>

      {/* Section 4: Client Login Credentials (only for admin/PM) */}
      {canEdit && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Client Login Credentials</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Client Email</label>
              <p className="text-sm font-medium text-gray-900">{fields['Client Email'] || '—'}</p>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Client Password</label>
              <p className="text-sm font-medium text-gray-900 font-mono bg-gray-100 px-2 py-1 rounded">
                {fields['Client Password'] || '—'}
              </p>
            </div>
          </div>
          <button
            onClick={copyLoginLink}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Copy size={14} />
            {copied ? 'Copied!' : 'Copy Login Link to Send to Client'}
          </button>
        </div>
      )}

      {/* Edit Modal */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Project" size="lg">
        <div className="space-y-4">
          {saveError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={14} /> {saveError}
            </div>
          )}
          {[
            { key: 'Address', label: 'Address', type: 'text' },
            { key: 'Homeowner Name', label: 'Homeowner Name', type: 'text' },
            { key: 'PM Assigned', label: 'PM Assigned', type: 'text' },
            { key: 'Client Email', label: 'Client Email', type: 'email' },
            { key: 'Client Password', label: 'Client Password', type: 'text' },
            { key: 'Client Phone', label: 'Client Phone', type: 'tel' },
          ].map(({ key, label, type }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                type={type}
                value={editForm[key] || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
          <div className="flex gap-3 justify-end pt-2">
            <button
              onClick={() => setEditModal(false)}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              disabled={saving}
              className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
            >
              {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, href }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
        <Icon className="text-blue-600" size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        {href ? (
          <a href={href} className="text-sm font-medium text-blue-600 hover:underline truncate block">
            {value || '—'}
          </a>
        ) : (
          <p className="text-sm font-medium text-gray-900 truncate">{value || '—'}</p>
        )}
      </div>
    </div>
  );
}
