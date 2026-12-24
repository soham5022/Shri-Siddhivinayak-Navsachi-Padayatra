/**
 * Official Google Sheets API v4 Server-Side Client (Deno WebCrypto RS256 OAuth2)
 * Stores no user PII in error logs and strictly neutralizes formula injection.
 */

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

export function sanitizeSheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const cleaned = String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  if (!cleaned) return '';
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function formatPhoneAsSheetText(phone: string | null | undefined): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? `'${cleaned}` : cleaned;
}

export function formatTimestampIst(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export function sanitizeSyncErrorMessage(raw: unknown): string {
  const msg = raw instanceof Error ? raw.message : String(raw ?? 'SYNC_ERROR');
  return msg
    .replace(/\b[6-9]\d{9}\b/g, '[PHONE_REDACTED]')
    .replace(/\b[\w.+-]+@[\w.-]+\.\w+\b/g, '[EMAIL_REDACTED]')
    .slice(0, 220);
}

export function computeBackoffSeconds(attemptCount: number): number {
  const safeAttempt = Math.max(1, Math.min(10, Math.floor(attemptCount)));
  return Math.min(3600, 30 * 2 ** (safeAttempt - 1));
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem
    .replace(/\\n/g, '\n')
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s+/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function mintGoogleAccessToken(
  serviceAccountEmail: string,
  privateKeyPem: string
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccountEmail,
      scope: SHEETS_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  );
  const assertion = `${signingInput}.${base64UrlEncode(new Uint8Array(signatureBuffer))}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || typeof tokenJson?.access_token !== 'string') {
    throw new Error(`OAUTH_TOKEN_FAILED_${tokenRes.status}`);
  }

  return tokenJson.access_token;
}

function encodeSheetRange(sheetName: string, rangeA1: string): string {
  const escapedName = sheetName.replace(/'/g, "''");
  return encodeURIComponent(`'${escapedName}'!${rangeA1}`);
}

function columnLetter(colIndexOneBased: number): string {
  let n = colIndexOneBased;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result || 'A';
}

export async function ensureWorksheetsExist(
  accessToken: string,
  spreadsheetId: string,
  worksheetNames: string[]
): Promise<{ title: string }> {
  const metaRes = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (metaRes.status === 403) throw new Error('SHEETS_PERMISSION_DENIED');
  if (metaRes.status === 404) throw new Error('SPREADSHEET_NOT_FOUND');
  if (metaRes.status === 429) throw new Error('RATE_LIMIT_429');
  if (!metaRes.ok) throw new Error(`SHEETS_META_HTTP_${metaRes.status}`);

  const meta = await metaRes.json();
  const existingTitles = new Set<string>(
    Array.isArray(meta?.sheets)
      ? meta.sheets
          .map((s: { properties?: { title?: string } }) => s?.properties?.title)
          .filter(Boolean)
      : []
  );

  const missing = worksheetNames.filter((name) => !existingTitles.has(name));
  if (missing.length > 0) {
    const batchRes = await fetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
        }),
      }
    );
    if (!batchRes.ok) throw new Error(`SHEETS_ADD_TAB_HTTP_${batchRes.status}`);
  }

  return { title: String(meta?.properties?.title ?? 'Google Spreadsheet') };
}

export async function getColumnARowIndexMap(
  accessToken: string,
  spreadsheetId: string,
  worksheetName: string
): Promise<Map<string, number>> {
  const range = encodeSheetRange(worksheetName, 'A:A');
  const res = await fetch(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 429) throw new Error('RATE_LIMIT_429');
  if (!res.ok) throw new Error(`SHEETS_READ_HTTP_${res.status}`);

  const json = await res.json();
  const values = Array.isArray(json?.values) ? (json.values as unknown[][]) : [];
  const rowMap = new Map<string, number>();

  for (let i = 0; i < values.length; i += 1) {
    const cell = typeof values[i]?.[0] === 'string' ? values[i][0].trim() : '';
    if (cell) {
      rowMap.set(cell, i + 1);
    }
  }
  return rowMap;
}

export async function ensureHeaderRow(
  accessToken: string,
  spreadsheetId: string,
  worksheetName: string,
  headers: string[],
  rowMap: Map<string, number>
): Promise<void> {
  if (rowMap.size > 0) return;
  const lastCol = columnLetter(headers.length);
  const range = encodeSheetRange(worksheetName, `A1:${lastCol}1`);
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [headers.map(sanitizeSheetCell)] }),
    }
  );
  if (res.status === 429) throw new Error('RATE_LIMIT_429');
  if (!res.ok) throw new Error(`SHEETS_HEADER_HTTP_${res.status}`);
  rowMap.set(headers[0] ?? 'Registration ID', 1);
}

export async function upsertSheetRowByCode(
  accessToken: string,
  spreadsheetId: string,
  worksheetName: string,
  registrationCode: string,
  rowValues: string[],
  rowMap: Map<string, number>
): Promise<void> {
  const existingRow = rowMap.get(registrationCode);
  const lastCol = columnLetter(rowValues.length);

  if (existingRow && existingRow > 1) {
    const range = encodeSheetRange(worksheetName, `A${existingRow}:${lastCol}${existingRow}`);
    const putRes = await fetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: [rowValues] }),
      }
    );
    if (putRes.status === 429) throw new Error('RATE_LIMIT_429');
    if (!putRes.ok) throw new Error(`SHEETS_PUT_HTTP_${putRes.status}`);
    return;
  }

  const appendRange = encodeSheetRange(worksheetName, `A:${lastCol}`);
  const postRes = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${appendRange}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [rowValues] }),
    }
  );
  if (postRes.status === 429) throw new Error('RATE_LIMIT_429');
  if (!postRes.ok) throw new Error(`SHEETS_APPEND_HTTP_${postRes.status}`);

  const appendJson = await postRes.json().catch(() => ({}));
  const updatedRange = String(appendJson?.updates?.updatedRange ?? '');
  const match = updatedRange.match(/!A(\d+):/);
  if (match?.[1]) {
    rowMap.set(registrationCode, Number(match[1]));
  } else {
    rowMap.set(registrationCode, rowMap.size + 1);
  }
}

export async function writeSummarySheet(
  accessToken: string,
  spreadsheetId: string,
  summaryWorksheetName: string,
  rows: string[][]
): Promise<void> {
  const clearRange = encodeSheetRange(summaryWorksheetName, 'A1:D30');
  await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${clearRange}:clear`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const putRange = encodeSheetRange(summaryWorksheetName, `A1:B${rows.length}`);
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${putRange}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: rows.map((r) => r.map(sanitizeSheetCell)),
      }),
    }
  );
  if (res.status === 429) throw new Error('RATE_LIMIT_429');
  if (!res.ok) throw new Error(`SHEETS_SUMMARY_HTTP_${res.status}`);
}

export async function clearSheetRowsExceptHeader(
  accessToken: string,
  spreadsheetId: string,
  worksheetName: string
): Promise<void> {
  const clearRange = encodeSheetRange(worksheetName, 'A2:Z5000');
  const res = await fetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${clearRange}:clear`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 429) throw new Error('RATE_LIMIT_429');
  if (!res.ok && res.status !== 400) {
    throw new Error(`SHEETS_CLEAR_HTTP_${res.status}`);
  }
}
