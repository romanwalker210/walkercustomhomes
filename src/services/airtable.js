/**
 * Airtable API Service
 * Requires environment variables:
 *   VITE_AIRTABLE_API_KEY  - your Airtable personal access token
 *   VITE_AIRTABLE_BASE_ID  - your Airtable base ID (starts with "app")
 */

const API_KEY = import.meta.env.VITE_AIRTABLE_API_KEY;
const BASE_ID = import.meta.env.VITE_AIRTABLE_BASE_ID;
const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`;

function getHeaders() {
  return {
    Authorization: `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
  };
}

function encodeTableName(name) {
  return encodeURIComponent(name);
}

/**
 * Fetch all records from a table with optional filter/sort
 * Handles Airtable pagination automatically
 */
export async function fetchRecords(tableName, options = {}) {
  const { filterByFormula, sort, fields, maxRecords } = options;
  const allRecords = [];
  let offset = null;

  do {
    const params = new URLSearchParams();
    if (filterByFormula) params.append('filterByFormula', filterByFormula);
    if (maxRecords) params.append('maxRecords', maxRecords);
    if (fields) fields.forEach((f) => params.append('fields[]', f));
    if (sort) {
      sort.forEach((s, i) => {
        params.append(`sort[${i}][field]`, s.field);
        if (s.direction) params.append(`sort[${i}][direction]`, s.direction);
      });
    }
    if (offset) params.append('offset', offset);

    const url = `${BASE_URL}/${encodeTableName(tableName)}?${params.toString()}`;
    const res = await fetch(url, { headers: getHeaders() });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Airtable error: ${res.status}`);
    }

    const data = await res.json();
    allRecords.push(...(data.records || []));
    offset = data.offset || null;
  } while (offset);

  return allRecords;
}

/**
 * Fetch a single record by ID
 */
export async function fetchRecord(tableName, recordId) {
  const url = `${BASE_URL}/${encodeTableName(tableName)}/${recordId}`;
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Airtable error: ${res.status}`);
  }
  return res.json();
}

/**
 * Create a new record
 */
export async function createRecord(tableName, fields) {
  const url = `${BASE_URL}/${encodeTableName(tableName)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Airtable error: ${res.status}`);
  }
  return res.json();
}

/**
 * Update a record (partial update)
 */
export async function updateRecord(tableName, recordId, fields) {
  const url = `${BASE_URL}/${encodeTableName(tableName)}/${recordId}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Airtable error: ${res.status}`);
  }
  return res.json();
}

/**
 * Delete a record
 */
export async function deleteRecord(tableName, recordId) {
  const url = `${BASE_URL}/${encodeTableName(tableName)}/${recordId}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Airtable error: ${res.status}`);
  }
  return res.json();
}

// ─── Domain-Specific Helpers ─────────────────────────────────────────────────

export async function fetchLeads() {
  return fetchRecords('Leads', {
    sort: [{ field: 'Name', direction: 'asc' }],
  });
}

export async function fetchChangeOrders(filterAddress = null) {
  const filter = filterAddress
    ? `{Project Address}='${filterAddress.replace(/'/g, "\\'")}'`
    : null;
  return fetchRecords('Change Orders', {
    filterByFormula: filter,
    sort: [{ field: 'Date Submitted', direction: 'desc' }],
  });
}

export async function fetchProjects() {
  return fetchRecords('Projects', {
    sort: [{ field: 'Address', direction: 'asc' }],
  });
}

export async function fetchProjectByClientEmail(email) {
  const formula = `{Client Email}='${email.replace(/'/g, "\\'")}'`;
  const records = await fetchRecords('Projects', { filterByFormula: formula });
  return records[0] || null;
}

export async function fetchChecklistForProject(address) {
  const formula = `{Project Address}='${address.replace(/'/g, "\\'")}'`;
  return fetchRecords('Checklist', { filterByFormula: formula });
}

export async function fetchChecklistItem(address, item) {
  const formula = `AND({Project Address}='${address.replace(/'/g, "\\'")}', {Checklist Item}='${item.replace(/'/g, "\\'")}')`;
  const records = await fetchRecords('Checklist', { filterByFormula: formula });
  return records[0] || null;
}

/**
 * Toggle a checklist item for a project.
 * Updates Projects "Completed Items" and manages Checklist table entries.
 */
export async function toggleChecklistItem(projectRecord, itemName, completed) {
  const current = projectRecord.fields['Completed Items'] || [];
  let updated;

  if (completed) {
    updated = current.includes(itemName) ? current : [...current, itemName];
  } else {
    updated = current.filter((i) => i !== itemName);
  }

  // Update the Projects table
  await updateRecord('Projects', projectRecord.id, { 'Completed Items': updated });

  // Manage Checklist table entry
  if (completed) {
    // Create checklist record with today's date
    const existing = await fetchChecklistItem(projectRecord.fields['Address'], itemName);
    if (!existing) {
      await createRecord('Checklist', {
        'Project Address': projectRecord.fields['Address'],
        'Checklist Item': itemName,
        'Completion Date': new Date().toISOString().split('T')[0],
      });
    }
  } else {
    // Remove checklist entry
    const existing = await fetchChecklistItem(projectRecord.fields['Address'], itemName);
    if (existing) {
      await deleteRecord('Checklist', existing.id);
    }
  }

  return updated;
}
