function escapeCsvCell(value) {
  const text = String(value ?? '');
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Serialize a list of incidents into RFC 4180 CSV text.
 */
export function buildIncidentsCsv(incidents = []) {
  const headers = [
    'Key',
    'Title',
    'Service',
    'Environment',
    'Severity',
    'Status',
    'Assignee',
    'MTTR (min)',
    'Tags',
    'Created At',
  ];

  const rows = incidents.map((inc) => [
    inc.incidentKey,
    inc.title,
    inc.service,
    inc.environment,
    inc.severity,
    inc.status,
    inc.assignee || 'Unassigned',
    inc.durationMinutes ?? '',
    (inc.tags || []).join('; '),
    inc.createdAt || '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadIncidentsCsv(incidents) {
  const csv = buildIncidentsCsv(incidents);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `opspulse-incidents-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
