import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, Trash2, RefreshCw, Mail, Phone, AlertCircle,
} from 'lucide-react';
import { fetchRecords, createRecord, updateRecord, deleteRecord } from '../../services/airtable';
import SearchBar from '../../components/ui/SearchBar';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

const EMPTY_FORM = { Name: '', Number: '', Email: '', Notes: '' };

export default function LeadPipeline() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('Name');
  const [sortDir, setSortDir] = useState('asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRecords('Leads', { sort: [{ field: 'Name', direction: 'asc' }] });
      setLeads(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = leads
    .filter((r) => {
      const q = search.toLowerCase();
      if (!q) return true;
      return (
        (r.fields['Name'] || '').toLowerCase().includes(q) ||
        (r.fields['Email'] || '').toLowerCase().includes(q) ||
        (r.fields['Number'] || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const va = (a.fields[sortField] || '').toLowerCase();
      const vb = (b.fields[sortField] || '').toLowerCase();
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };

  const openCreate = () => {
    setEditLead(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (rec) => {
    setEditLead(rec);
    setForm({
      Name: rec.fields['Name'] || '',
      Number: rec.fields['Number'] || '',
      Email: rec.fields['Email'] || '',
      Notes: rec.fields['Notes'] || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.Name.trim()) { setFormError('Name is required.'); return; }
    setSaving(true);
    setFormError('');
    try {
      if (editLead) {
        await updateRecord('Leads', editLead.id, form);
      } else {
        await createRecord('Leads', form);
      }
      setModalOpen(false);
      load();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteRecord('Leads', deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-300 ml-1">↕</span>;
    return <span className="text-blue-500 ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Lead Pipeline</h1>
        <p className="text-sm text-gray-500 mt-1">Manage all incoming construction leads</p>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex-1 w-full">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by name, email, or phone..."
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={load}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus size={14} /> Add Lead
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState title="No leads found" message="Add your first lead or adjust your search." />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {[
                    { key: 'Name', label: 'Name' },
                    { key: 'Number', label: 'Phone' },
                    { key: 'Email', label: 'Email' },
                    { key: 'Notes', label: 'Notes' },
                    { key: null, label: 'Actions' },
                  ].map(({ key, label }) => (
                    <th
                      key={label}
                      onClick={key ? () => handleSort(key) : undefined}
                      className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${
                        key ? 'cursor-pointer hover:bg-gray-100' : ''
                      }`}
                    >
                      {label}
                      {key && <SortIcon field={key} />}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((rec, idx) => (
                  <tr key={rec.id} className={`hover:bg-gray-50 ${idx % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                    <td className="px-4 py-3 font-medium text-gray-900">{rec.fields['Name'] || '—'}</td>
                    <td className="px-4 py-3">
                      {rec.fields['Number'] ? (
                        <a
                          href={`tel:${rec.fields['Number']}`}
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <Phone size={13} /> {rec.fields['Number']}
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {rec.fields['Email'] ? (
                        <a
                          href={`mailto:${rec.fields['Email']}`}
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <Mail size={13} /> {rec.fields['Email']}
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">
                      {rec.fields['Notes'] || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(rec)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteId(rec.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-500">
            {filtered.length} lead{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editLead ? 'Edit Lead' : 'Add New Lead'}
      >
        <div className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={14} /> {formError}
            </div>
          )}
          {[
            { key: 'Name', label: 'Name *', type: 'text', placeholder: 'Full name' },
            { key: 'Number', label: 'Phone Number', type: 'tel', placeholder: '(555) 123-4567' },
            { key: 'Email', label: 'Email Address', type: 'email', placeholder: 'email@example.com' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.Notes}
              onChange={(e) => setForm((f) => ({ ...f, Notes: e.target.value }))}
              rows={3}
              placeholder="Additional notes..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex gap-3 justify-end pt-1">
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
            >
              {saving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {editLead ? 'Save Changes' : 'Add Lead'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        title="Delete Lead"
        message="Are you sure you want to delete this lead? This action cannot be undone."
      />
    </div>
  );
}
