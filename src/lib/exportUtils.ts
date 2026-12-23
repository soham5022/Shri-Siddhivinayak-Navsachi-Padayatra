import writeXlsxFile from 'write-excel-file/browser';
import type { Row } from 'write-excel-file/browser';
import type { AdminParticipantRow, RegistrationFieldConfig } from '../types/database';

function sanitizeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

function buildHeadersAndRows(
  participants: AdminParticipantRow[],
  fields: RegistrationFieldConfig[]
): { headers: string[]; rows: Array<Array<string | number | boolean>> } {
  const dynamicFields = fields.filter(
    (f) =>
      ![
        'full_name',
        'mobile_number',
        'email',
        'locality',
        'age',
        'age_group',
        'gender',
        'address',
        'emergency_contact',
      ].includes(f.field_key)
  );

  const headers = [
    'Registration ID',
    'Full Name',
    'Mobile Number',
    'Age',
    'Age Group',
    'Gender',
    'Address',
    'Locality',
    'Email',
    'Is Minor',
    'Guardian Name',
    'Guardian Mobile',
    'Guardian Consent',
    'Emergency Contact',
    'Status',
    'Pass Status',
    'Checked In At',
    'Badge Distributed At',
    'Coupon Distributed At',
    'Language',
    'Registered At',
    ...dynamicFields.map((f) => f.label_en || f.field_key),
  ];

  const rows = participants.map((p) => {
    const respMap = new Map<string, string>();
    for (const r of p.responses ?? []) {
      respMap.set(r.field_key, r.response_value);
    }

    const baseCols: Array<string | number | boolean> = [
      p.registration_code,
      p.full_name,
      p.mobile_number,
      p.age ?? respMap.get('age') ?? '',
      p.age_group ?? '',
      p.gender ?? respMap.get('gender') ?? '',
      p.address ?? respMap.get('address') ?? '',
      p.locality ?? '',
      p.email ?? '',
      p.is_minor ? 'Yes' : 'No',
      p.guardian_name ?? '',
      p.guardian_mobile ?? '',
      p.is_minor ? (p.guardian_consent ? 'Yes' : 'No') : '',
      p.emergency_contact ?? '',
      p.status,
      p.pass_status ?? 'active',
      p.checked_in_at ?? '',
      p.badge_distributed_at ?? '',
      p.coupon_distributed_at ?? '',
      p.language_preference,
      p.created_at,
    ];

    const extraCols = dynamicFields.map((f) => respMap.get(f.field_key) ?? '');
    return [...baseCols, ...extraCols];
  });

  return { headers, rows };
}

export function exportParticipantsCsv(
  participants: AdminParticipantRow[],
  fields: RegistrationFieldConfig[],
  passPrefix: string
): void {
  const { headers, rows } = buildHeadersAndRows(participants, fields);
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateSlug = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${passPrefix}-participants-${dateSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportParticipantsExcel(
  participants: AdminParticipantRow[],
  fields: RegistrationFieldConfig[],
  passPrefix: string
): Promise<void> {
  const { headers, rows } = buildHeadersAndRows(participants, fields);

  const sheetData: Row[] = [
    headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...rows.map((row) =>
      row.map((cell) => ({
        value: cell === null || cell === undefined ? '' : String(cell),
      }))
    ),
  ];

  const dateSlug = new Date().toISOString().slice(0, 10);
  await writeXlsxFile(sheetData, {
    sheet: 'Participants',
  }).toFile(`${passPrefix}-participants-${dateSlug}.xlsx`);
}
