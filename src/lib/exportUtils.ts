import type { Row } from 'write-excel-file/browser';
import type { AdminParticipantRow, RegistrationFieldConfig } from '../types/database';

function escapeCsvCell(value: string): string {
  const clean = value.replace(/\r?\n/g, ' ');
  if (clean.includes(',') || clean.includes('"') || clean.includes(';')) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

function buildExportColumns(customFields: RegistrationFieldConfig[]) {
  const dynamicCols = customFields.filter(
    (f) =>
      ![
        'full_name',
        'mobile_number',
        'email',
        'locality',
        'age_group',
        'gender',
        'emergency_contact',
      ].includes(f.field_key)
  );

  const headers = [
    'Registration ID',
    'Full Name',
    'Mobile Number',
    'Email',
    'Locality',
    'Age Group',
    'Emergency Contact',
    'Status',
    'Checked In',
    'Checked In At',
    'Badge Distributed',
    'Coupon Distributed',
    'Registered At',
    ...dynamicCols.map((f) => f.label_en),
  ];

  return { headers, dynamicCols };
}

function participantToCells(
  row: AdminParticipantRow,
  dynamicCols: RegistrationFieldConfig[]
): string[] {
  const responseMap = new Map((row.responses ?? []).map((r) => [r.field_key, r.response_value]));
  return [
    row.registration_code,
    row.full_name,
    row.mobile_number,
    row.email ?? '',
    row.locality ?? '',
    row.age_group ?? '',
    row.emergency_contact ?? '',
    row.status,
    row.checked_in_at ? 'Yes' : 'No',
    row.checked_in_at ? new Date(row.checked_in_at).toLocaleString() : '',
    row.badge_distributed_at ? 'Yes' : 'No',
    row.coupon_distributed_at ? 'Yes' : 'No',
    new Date(row.created_at).toLocaleString(),
    ...dynamicCols.map((col) => responseMap.get(col.field_key) ?? ''),
  ];
}

export function exportParticipantsCsv(
  rows: AdminParticipantRow[],
  customFields: RegistrationFieldConfig[],
  filenamePrefix: string
): void {
  const { headers, dynamicCols } = buildExportColumns(customFields);
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => participantToCells(r, dynamicCols).map(escapeCsvCell).join(',')),
  ];

  // UTF-8 BOM ensures Excel opens Marathi Devanagari characters properly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-participants.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportParticipantsExcel(
  rows: AdminParticipantRow[],
  customFields: RegistrationFieldConfig[],
  filenamePrefix: string
): Promise<void> {
  const { headers, dynamicCols } = buildExportColumns(customFields);

  const headerRow: Row = headers.map((text) => ({
    value: text,
    fontWeight: 'bold' as const,
    backgroundColor: '#F6EBDA',
    color: '#650E1B',
  }));

  const dataRows: Row[] = rows.map((row) =>
    participantToCells(row, dynamicCols).map((val) => ({
      type: String,
      value: val,
    }))
  );

  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: 'Participants',
    columns: headers.map(() => ({ width: 22 })),
  }).toFile(`${filenamePrefix}-participants.xlsx`);
}
