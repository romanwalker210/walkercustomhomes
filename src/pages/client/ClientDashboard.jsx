import { useState, useEffect, useCallback } from 'react';
import {
  Home, User, Mail, Phone, CheckCircle2, Circle, Download,
  AlertCircle, DollarSign, Check,
} from 'lucide-react';
import { fetchRecord, fetchChangeOrders, fetchChecklistForProject } from '../../services/airtable';
import { useAuth } from '../../contexts/AuthContext';
import ProgressBar from '../../components/ui/ProgressBar';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { CHECKLIST_ITEMS, TOTAL_CHECKLIST_ITEMS, PM_ACCOUNTS } from '../../config/constants';

export default function ClientDashboard() {
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [changeOrders, setChangeOrders] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [proj, cos, cl] = await Promise.all([
        fetchRecord('Projects', user.projectId),
        fetchChangeOrders(user.projectAddress),
        fetchChecklistForProject(user.projectAddress),
      ]);
      setProject(proj);
      setChangeOrders(cos);
      setChecklist(cl);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user.projectId, user.projectAddress]);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <LoadingSpinner size="lg" text="Loading your project..." />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <AlertCircle className="text-red-500 mx-auto mb-3" size={40} />
        <p className="text-red-600 mb-4">{error}</p>
        <button onClick={load} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
          Retry
        </button>
      </div>
    </div>
  );

  if (!project) return null;

  const fields = project.fields;
  const completedItems = fields['Completed Items'] || [];
  const completionPercent = (completedItems.length / TOTAL_CHECKLIST_ITEMS) * 100;

  // Build date map
  const dateMap = {};
  checklist.forEach((r) => { dateMap[r.fields['Checklist Item']] = r.fields['Completion Date']; });

  // Find PM info
  const pmAccount = PM_ACCOUNTS.find(
    (p) => p.name === fields['PM Assigned'] || p.email === fields['PM Assigned']
  );

  // Change order stats
  const totalCO = changeOrders.reduce((s, r) => s + (parseFloat(r.fields['Price']) || 0), 0);
  const totalPaid = changeOrders
    .filter((r) => r.fields['Payment Status'] === 'Paid')
    .reduce((s, r) => s + (parseFloat(r.fields['Price']) || 0), 0);
  const totalOutstanding = totalCO - totalPaid;
  const fmt = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'checklist', label: 'Progress' },
    { key: 'changeorders', label: 'Change Orders' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Client Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              WC
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Walker Custom Homes</p>
              <p className="text-xs text-gray-500 hidden sm:block">{fields['Address']}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user.name}</p>
              <p className="text-xs text-gray-500">Homeowner</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold">
              {(user.name || 'H')[0].toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-2xl p-6 mb-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-blue-200 text-sm mb-1">Your Project</p>
              <h1 className="text-2xl font-bold mb-1">{fields['Address']}</h1>
              <p className="text-blue-200 text-sm">{fields['Homeowner Name']}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-blue-200 text-xs mb-1">Completion</p>
              <p className="text-3xl font-bold">{Math.round(completionPercent)}%</p>
              <p className="text-blue-200 text-xs">{completedItems.length}/{TOTAL_CHECKLIST_ITEMS} items</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="bg-blue-900/40 rounded-full h-3 overflow-hidden">
              <div
                className="h-3 bg-white rounded-full transition-all duration-700"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-xl border border-gray-200 p-1 mb-6">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors ${
                activeTab === key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Project Info */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Project Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoRow icon={Home} label="Address" value={fields['Address']} />
                <InfoRow icon={User} label="Homeowner" value={fields['Homeowner Name']} />
                <InfoRow icon={User} label="Project Manager" value={fields['PM Assigned']} />
                {pmAccount && (
                  <InfoRow
                    icon={Mail}
                    label="PM Email"
                    value={pmAccount.email}
                    href={`mailto:${pmAccount.email}`}
                  />
                )}
                {fields['Client Phone'] && (
                  <InfoRow
                    icon={Phone}
                    label="Your Phone"
                    value={fields['Client Phone']}
                    href={`tel:${fields['Client Phone']}`}
                  />
                )}
              </div>
            </div>

            {/* PM Contact */}
            {fields['PM Assigned'] && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-900 mb-4">Contact Your Project Manager</h2>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="text-blue-600" size={22} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{fields['PM Assigned']}</p>
                    <p className="text-sm text-gray-500">Project Manager</p>
                  </div>
                </div>
                {pmAccount && (
                  <div className="mt-4 flex gap-3">
                    <a
                      href={`mailto:${pmAccount.email}`}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                    >
                      <Mail size={14} /> Email PM
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Summary stats */}
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                label="Completed"
                value={completedItems.length}
                sub={`of ${TOTAL_CHECKLIST_ITEMS} items`}
                color="green"
                icon={Check}
              />
              <StatCard
                label="Change Orders"
                value={changeOrders.length}
                sub="total"
                color="blue"
                icon={DollarSign}
              />
              <StatCard
                label="Outstanding"
                value={fmt(totalOutstanding)}
                sub="unpaid"
                color="orange"
                icon={AlertCircle}
              />
            </div>
          </div>
        )}

        {/* Tab: Checklist */}
        {activeTab === 'checklist' && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-900">Construction Progress</h2>
              <span className="text-sm text-gray-500">
                {completedItems.length}/{TOTAL_CHECKLIST_ITEMS} complete
              </span>
            </div>
            <div className="mb-4">
              <ProgressBar percent={completionPercent} size="lg" />
            </div>
            <div className="space-y-2">
              {CHECKLIST_ITEMS.map((item, idx) => {
                const isComplete = completedItems.includes(item);
                const date = dateMap[item];
                return (
                  <div
                    key={item}
                    className={`flex items-center gap-3 p-3 rounded-lg border ${
                      isComplete ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {isComplete ? (
                        <CheckCircle2 className="text-green-500" size={20} />
                      ) : (
                        <Circle className="text-gray-300" size={20} />
                      )}
                    </div>
                    <span className="text-sm text-gray-400 min-w-[1.5rem] font-mono">{idx + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isComplete ? 'text-green-800' : 'text-gray-600'}`}>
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
          </div>
        )}

        {/* Tab: Change Orders */}
        {activeTab === 'changeorders' && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-xl font-bold text-gray-900">{changeOrders.length}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Orders</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-xl font-bold text-green-600">{fmt(totalPaid)}</p>
                <p className="text-xs text-gray-500 mt-0.5">Paid</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-xl font-bold text-orange-600">{fmt(totalOutstanding)}</p>
                <p className="text-xs text-gray-500 mt-0.5">Outstanding</p>
              </div>
            </div>

            {changeOrders.length === 0 ? (
              <EmptyState title="No change orders" message="No change orders have been filed for your project yet." />
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="divide-y divide-gray-100">
                  {changeOrders.map((rec, idx) => {
                    const invoice = rec.fields['Invoice'];
                    const hasInvoice = Array.isArray(invoice) && invoice.length > 0;
                    return (
                      <div key={rec.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-xs text-gray-400">#{idx + 1}</span>
                              <StatusBadge status={rec.fields['Status'] || 'Pending'} />
                              <StatusBadge status={rec.fields['Payment Status'] || 'Not Yet Paid'} />
                            </div>
                            <p className="text-sm font-medium text-gray-900">
                              {rec.fields['Description'] || '—'}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Submitted: {rec.fields['Date Submitted'] || '—'}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-base font-bold text-gray-900">
                              {rec.fields['Price']
                                ? `$${parseFloat(rec.fields['Price']).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                                : '—'}
                            </p>
                            {hasInvoice && (
                              <a
                                href={invoice[0].url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1"
                              >
                                <Download size={11} /> Invoice
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-gray-500">{changeOrders.length} change orders</span>
                  <span className="text-sm font-semibold text-gray-900">Total: {fmt(totalCO)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, href }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="text-blue-600" size={14} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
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

function StatCard({ icon: Icon, label, value, sub, color }) {
  const colors = {
    green: 'text-green-600 bg-green-50',
    blue: 'text-blue-600 bg-blue-50',
    orange: 'text-orange-600 bg-orange-50',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
      <div className={`w-8 h-8 rounded-lg ${colors[color]} flex items-center justify-center mx-auto mb-2`}>
        <Icon size={15} className={colors[color].split(' ')[0]} />
      </div>
      <p className="text-lg font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
    </div>
  );
}
