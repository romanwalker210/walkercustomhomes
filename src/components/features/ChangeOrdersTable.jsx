import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, Trash2, RefreshCw, Download, Upload,
  DollarSign, AlertCircle, Check, Clock,
} from 'lucide-react';
import {
  fetchChangeOrders, createRecord, updateRecord, deleteRecord,
} from '../../services/airtable';
import StatusBadge from '../ui/StatusBadge';
import SearchBar from '../ui/SearchBar';
import Modal from '../ui/Modal';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSpinner from '../ui/LoadingSpinner';
import EmptyState from '../ui/EmptyState';
import { CO_STATUS, PAYMENT_STATUS } from '../../config/constants';

const EMPTY_FORM = {
  'Project Address': '',
  Description: '',
  Price: '',
  'Date Submitted': new Date().toISOString().split('T')[0],
  Status: 'Pending',
  'Payment Status': 'Not Yet Paid',
  'Invoice URL': '',
};

export default function ChangeOrdersTable({ filterAddress = null, canDelete = false, canCreate = true }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [sortField, setSortField] = useState('Date Submitted');
  const [sortDir, setSortDir] = useState('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchChangeOrders(filterAddress);
      setRecords(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filterAddress]);

  useEffect(() => { load(); }, [load]);

  // Filtering + sorting
  const filtered = records
    .filter((r) => {
      const addr = (r.fields['Project Address'] || '').toLowerCase();
      const desc = (r.fields['Description'] || '').toLowerCase();
      const q = search.toLowerCase();
      const matchSearch = !q || addr.includes(q) || desc.includes(q);
      const matchStatus = !statusFilter || r.fields['Status'] === statusFilter;
      const matchPayment = !paymentFilter || r.fields['Payment Status'] === paymentFilter;
      return matchSearch && matchStatus && matchPayment;
    })
    .sort((a, b) => {
      let va = a.fields[sortField] || '';
      let vb = b.fields[sortField] || '';
      if (sortField === 'Price') {
        va = parseFloat(va) || 0;
        vb = parseFloat(vb) || 0;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  // Summary stats
  const totalCost = records.reduce((s, r) => s + (parseFloat(r.fields['Price']) || 0), 0);
  const totalPaid = records
    .filter((r) => r.fields['Payment Status'] === 'Paid')
    .reduce((s, r) => s + (parseFloat(r.fields['Price']) || 0), 0);
  const totalOutstanding = totalCost - totalPaid;

  const fmt = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };

  const openCreate = () => {
    setEditRecord(null);
    setForm({ ...EMPTY_FORM, 'Project Address': filterAddress || '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (rec) => {
    setEditRecord(rec);
    const inv = rec.fields['Invoice'];
    setForm({
      'Project Address': rec.fields['Project Address'] || '',
      Description: rec.fields['Description'] || '',
      Price: rec.fields['Price'] || '',
      'Date Submitted': rec.fields['Date Submitted'] || '',
      Status: rec.fields['Status'] || 'Pending',
      'Payment Status': rec.fields['Payment Status'] || 'Not Yet Paid',
      'Invoice URL': Array.isArray(inv) && inv.length > 0 ? inv[0].url : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form['Project Address'].trim()) { setFormError('Project Address is required.'); return; }
    if (!form['Description'].trim()) { setFormError('Description is required.'); return; }
    setSaving(true);
    setFormError('');
    try {
      const fields = {
        'Project Address': form['Project Address'].trim(),
        Description: form['Description'].trim(),
        Price: parseFloat(form['Price']) || 0,
        'Date Submitted': form['Date Submitted'],
        Status: form['Status'],
        'Payment Status': form['Payment Status'],
      };
      if (form['Invoice URL'].trim()) {
        fields['Invoice'] = [{ url: form['Invoice URL'].trim() }];
      }
      if (editRecord) {
        await updateRecord('Change Orders', editRecord.id, fields);
      } else {
        await createRecord('Change Orders', fields);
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
      await deleteRecord('Change Orders', deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleStatusChange = async (rec, field, value) => {
    try {
      await updateRecord('Change Orders', rec.id, { [field]: value });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-300 ml-1">↕</span>;
    return <span className="text-blue-500 ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      {error && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Summary Stats */}
      {!filterAddress && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Change Orders', value: records.length, icon: Clock, color: 'blue' },
            { label: 'Total Cost', value: fmt(totalCost), icon: DollarSign, color: 'purple' },
            { label: 'Total Paid', value: fmt(totalPaid), icon: Check, color: 'green' },
            { label: 'Outstanding', value: fmt(totalOutstanding), icon: AlertCircle, color: 'orange' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className={`w-9 h-9 rounded-lg bg-${color}-100 flex items-center justify-center mb-3`}>
                <Icon className={`text-${color}-600`} size={18} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2 flex-1 w-full sm:w-auto">
            <div className="flex-1 min-w-0">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search by address or description..."
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All Statuses</option>
              {Object.values(CO_STATUS).map((s) => <option key={s}>{s}</option>)}
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All Payment Statuses</option>
              {Object.values(PAYMENT_STATUS).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={load}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            {canCreate && (
              <button
                onClick={openCreate}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <Plus size={14} /> Add
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No change orders found"
          message="No change orders match your current filters."
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {[
                    { key: 'Project Address', label: 'Address' },
                    { key: 'Description', label: 'Description' },
                    { key: 'Price', label: 'Price' },
                    { key: 'Date Submitted', label: 'Date' },
                    { key: 'Status', label: 'Status' },
                    { key: 'Payment Status', label: 'Payment' },
                    { key: null, label: 'Invoice' },
                    { key: null, label: 'Actions' },
                  ].map(({ key, label }) => (
                    <th
                      key={label}
                      onClick={key ? () => handleSort(key) : undefined}
                      className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap ${key ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                    >
                      {label}
                      {key && <SortIcon field={key} />}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((rec, idx) => {
                  const invoice = rec.fields['Invoice'];
                  const hasInvoice = Array.isArray(invoice) && invoice.length > 0;
                  return (
                    <tr key={rec.id} className={`hover:bg-gray-50 ${idx % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                      <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                        {rec.fields['Project Address'] || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">
                        {rec.fields['Description'] || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-900 font-medium whitespace-nowrap">
                        {rec.fields['Price'] ? `$${parseFloat(rec.fields['Price']).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {rec.fields['Date Submitted'] || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={rec.fields['Status'] || 'Pending'}
                          onChange={(e) => handleStatusChange(rec, 'Status', e.target.value)}
                          className={`text-xs px-2 py-1 rounded-full border font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                            rec.fields['Status'] === 'Approved'
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : rec.fields['Status'] === 'Rejected'
                              ? 'bg-red-100 text-red-800 border-red-200'
                              : 'bg-yellow-100 text-yellow-800 border-yellow-200'
                          }`}
                        >
                          {Object.values(CO_STATUS).map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={rec.fields['Payment Status'] || 'Not Yet Paid'}
                          onChange={(e) => handleStatusChange(rec, 'Payment Status', e.target.value)}
                          className={`text-xs px-2 py-1 rounded-full border font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                            rec.fields['Payment Status'] === 'Paid'
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : 'bg-orange-100 text-orange-800 border-orange-200'
                          }`}
                        >
                          {Object.values(PAYMENT_STATUS).map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {hasInvoice ? (
                          <a
                            href={invoice[0].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs font-medium"
                          >
                            <Download size={12} /> Download
                          </a>
                        ) : (
                          <span className="text-gray-400 text-xs">None</span>
                        )}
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
                          {canDelete && (
                            <button
                              onClick={() => setDeleteId(rec.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-500">
            Showing {filtered.length} of {records.length} change orders
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editRecord ? 'Edit Change Order' : 'Add Change Order'}
        size="lg"
      >
        <div className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={14} /> {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Address *</label>
              <input
                type="text"
                value={form['Project Address']}
                onChange={(e) => setForm((f) => ({ ...f, 'Project Address': e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="123 Main St"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea
                value={form['Description']}
                onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Describe the change order..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
              <input
                type="number"
                value={form['Price']}
                onChange={(e) => setForm((f) => ({ ...f, Price: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date Submitted</label>
              <input
                type="date"
                value={form['Date Submitted']}
                onChange={(e) => setForm((f) => ({ ...f, 'Date Submitted': e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form['Status']}
                onChange={(e) => setForm((f) => ({ ...f, Status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(CO_STATUS).map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Status</label>
              <select
                value={form['Payment Status']}
                onChange={(e) => setForm((f) => ({ ...f, 'Payment Status': e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(PAYMENT_STATUS).map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Invoice URL <span className="text-gray-400 font-normal">(paste a direct link)</span>
              </label>
              <div className="relative">
                <Upload className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  type="url"
                  value={form['Invoice URL']}
                  onChange={(e) => setForm((f) => ({ ...f, 'Invoice URL': e.target.value }))}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-2 justify-end">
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
              {editRecord ? 'Save Changes' : 'Create Change Order'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        title="Delete Change Order"
        message="Are you sure you want to delete this change order? This action cannot be undone."
      />
    </div>
  );
}
