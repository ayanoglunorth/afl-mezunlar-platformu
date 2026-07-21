import type { CSVAlumniRow, CSVParseResult } from '@/types/database';

/**
 * Normalize Turkish characters for name matching
 */
export function normalizeTurkishName(name: string): string {
  return name
    .toUpperCase()
    .replace(/İ/g, 'I')
    .replace(/Ğ/g, 'G')
    .replace(/Ü/g, 'U')
    .replace(/Ş/g, 'S')
    .replace(/Ö/g, 'O')
    .replace(/Ç/g, 'C')
    .replace(/ı/g, 'I')
    .replace(/ğ/g, 'G')
    .replace(/ü/g, 'U')
    .replace(/ş/g, 'S')
    .replace(/ö/g, 'O')
    .replace(/ç/g, 'C')
    .replace(/â/g, 'A')
    .replace(/î/g, 'I')
    .replace(/û/g, 'U')
    .trim();
}

/**
 * Parse the student number field from CSV
 * Input: "202200.0" -> { studentNumber: "202200", graduationYear: 2022 }
 */
export function parseStudentNumber(raw: string): { studentNumber: string; graduationYear: number } | null {
  if (!raw) return null;
  
  // Clean the value: remove ".0" suffix, trim whitespace
  const cleaned = String(raw).replace(/\.0$/, '').replace(/\.0+$/, '').trim();
  
  if (!cleaned || cleaned.length < 4) return null;
  
  // First 4 digits = graduation year
  const graduationYear = parseInt(cleaned.substring(0, 4), 10);
  
  if (isNaN(graduationYear) || graduationYear < 1900 || graduationYear > 2100) {
    return null;
  }
  
  return { studentNumber: cleaned, graduationYear };
}

/**
 * Known column name mappings for the CSV schema
 * Handles variations in header naming
 */
const COLUMN_MAPPINGS = {
  sequence: ['sıra', 'sira', 'no', '#'],
  studentNumber: ['öğr. no', 'ogr. no', 'öğrenci no', 'ogrenci no', 'öğr.no', 'ogr.no', 'öğr no', 'ogr no'],
  fullName: ['adı soyadı', 'adi soyadi', 'ad soyad', 'adı-soyadı', 'isim'],
  fieldOfStudy: ['alan / dal', 'alan/dal', 'alan', 'bölüm', 'bolum', 'alan / dal'],
};

function findColumn(headers: string[], candidates: string[]): number {
  const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
  for (const candidate of candidates) {
    const idx = normalizedHeaders.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  // Try partial match
  for (const candidate of candidates) {
    const idx = normalizedHeaders.findIndex(h => h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Parse a CSV/Excel file buffer into structured alumni data
 */
export function parseAlumniCSV(data: unknown[][]): CSVParseResult {
  const result: CSVParseResult = {
    success: [],
    errors: [],
    totalRows: 0,
  };

  if (!data || data.length < 2) {
    result.errors.push({ row: 0, message: 'Dosya boş veya başlık satırı eksik.' });
    return result;
  }

  // Fix for semicolon-separated CSVs parsed as single column by XLSX
  let processedData = data;
  if (data[0].length === 1 && String(data[0][0] || '').includes(';')) {
    processedData = data.map(row => String(row[0] || '').split(';').map(c => c.trim()));
  }

  // First row is headers
  const headers = processedData[0].map(h => String(h || ''));
  
  // Find column indices
  const seqIdx = findColumn(headers, COLUMN_MAPPINGS.sequence);
  const snIdx = findColumn(headers, COLUMN_MAPPINGS.studentNumber);
  const nameIdx = findColumn(headers, COLUMN_MAPPINGS.fullName);
  const fieldIdx = findColumn(headers, COLUMN_MAPPINGS.fieldOfStudy);

  if (snIdx === -1) {
    result.errors.push({ row: 0, message: 'Öğrenci numarası sütunu bulunamadı. Beklenen: "Öğr. No"' });
    return result;
  }

  if (nameIdx === -1) {
    result.errors.push({ row: 0, message: 'İsim sütunu bulunamadı. Beklenen: "Adı Soyadı"' });
    return result;
  }

  // Parse data rows
  for (let i = 1; i < processedData.length; i++) {
    const row = processedData[i];
    result.totalRows++;

    if (!row || row.length === 0 || row.every(cell => !cell)) {
      continue; // Skip empty rows
    }

    const rawStudentNumber = String(row[snIdx] || '');
    const rawName = String(row[nameIdx] || '').trim();

    if (!rawName) {
      result.errors.push({ row: i + 1, message: 'İsim alanı boş.' });
      continue;
    }

    const parsed = parseStudentNumber(rawStudentNumber);
    if (!parsed) {
      result.errors.push({ row: i + 1, message: `Geçersiz öğrenci numarası: "${rawStudentNumber}"` });
      continue;
    }

    const entry: CSVAlumniRow = {
      sequenceNumber: seqIdx !== -1 ? parseInt(String(row[seqIdx] || '0').replace(/\.0$/, ''), 10) || 0 : i,
      studentNumber: parsed.studentNumber,
      fullName: rawName.toUpperCase(),
      fieldOfStudy: fieldIdx !== -1 ? String(row[fieldIdx] || '').trim() : '',
      graduationYear: parsed.graduationYear,
    };

    result.success.push(entry);
  }

  return result;
}
