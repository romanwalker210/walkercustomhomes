import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, ChevronRight, Home, User, AlertCircle } from 'lucide-react';
import { fetchProjects } from '../../services/airtable';
import ProgressBar from '../ui/ProgressBar';
import SearchBar from '../ui/SearchBar';
import LoadingSpinner from '../ui/LoadingSpinner';
import EmptyState from '../ui/EmptyState';
import { TOTAL_CHECKLIST_ITEMS } from '../../config/constants';

export default function ProjectsList({ detailBasePath }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('Address');
  const [sortDir, setSortDir] = useState('asc');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getPercent = (rec) => {
    const completed = rec.fields['Completed Items'] || [];
    return Math.round((completed.length / TOTAL_CHECKLIST_ITEMS) * 100);
  };

  const filtered = projects
    .filter((r) => {
      const q = search.toLowerCase();
      if (!q) return true;
      const addr = (r.fields['Address'] || '').toLowerCase();
      const name = (r.fields['Homeowner Name'] || '').toLowerCase();
      const pm = (r.fields['PM Assigned'] || '').toLowerCase();
      return addr.includes(q) || name.includes(q) || pm.includes(q);
    })
    .sort((a, b) => {
      let va, vb;
      if (sortField === 'Completion') {
        va = getPercent(a);
        vb = getPercent(b);
      } else {
        va = (a.fields[sortField] || '').toLowerCase();
        vb = (b.fields[sortField] || '').toLowerCase();
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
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

      {/* Header / Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex-1 w-full sm:w-auto">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by address, homeowner, or PM..."
            />
          </div>
          <button
            onClick={load}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState title="No projects found" message="No projects match your search." icon={Home} />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {[
                    { key: 'Address', label: 'Address' },
                    { key: 'Homeowner Name', label: 'Homeowner' },
                    { key: 'PM Assigned', label: 'PM Assigned' },
                    { key: 'Completion', label: 'Completion' },
                    { key: null, label: '' },
                  ].map(({ key, label }) => (
                    <th
                      key={label || 'action'}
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
                {filtered.map((rec, idx) => {
                  const pct = getPercent(rec);
                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-blue-50 cursor-pointer transition-colors ${
                        idx % 2 === 0 ? '' : 'bg-gray-50/30'
                      }`}
                      onClick={() => navigate(`${detailBasePath}/${rec.id}`)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <Home className="text-blue-600" size={13} />
                          </div>
                          <span className="font-medium text-gray-900">
                            {rec.fields['Address'] || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <div className="flex items-center gap-1.5">
                          <User size={13} className="text-gray-400" />
                          {rec.fields['Homeowner Name'] || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {rec.fields['PM Assigned'] || '—'}
                      </td>
                      <td className="px-4 py-3 min-w-[160px]">
                        <ProgressBar percent={pct} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight size={16} className="text-gray-400 ml-auto" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-500">
            {filtered.length} project{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}
