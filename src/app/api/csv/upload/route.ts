import { createAdminClient } from '@/lib/supabase/admin';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { parseAlumniCSV } from '@/lib/csv-parser';
import { repairTurkishText } from '@/lib/turkish-text';
import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function POST(request: NextRequest) {
  try {
    const adminContext = await requirePlatformAdmin();
    if (!adminContext) {
      return NextResponse.json({ success: false, error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const action = formData.get('action') as string;

    if (!file) {
      return NextResponse.json({ success: false, error: 'Dosya bulunamadı.' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as unknown[][];
    const parseResult = parseAlumniCSV(rawData);

    if (action === 'preview') {
      return NextResponse.json({
        success: true,
        data: parseResult.success,
        errors: parseResult.errors,
        totalRows: parseResult.totalRows,
      });
    }

    if (action === 'upload') {
      if (parseResult.success.length === 0) {
        return NextResponse.json({
          success: false,
          error: 'Yüklenecek geçerli veri bulunamadı.',
        });
      }

      const adminClient = createAdminClient();
      const rows = parseResult.success.map((row) => ({
        sequence_number: row.sequenceNumber,
        student_number: row.studentNumber,
        full_name: repairTurkishText(row.fullName).toLocaleUpperCase('tr-TR'),
        field_of_study: repairTurkishText(row.fieldOfStudy) || null,
        graduation_year: row.graduationYear,
        uploaded_by: adminContext.userId,
      }));

      const { error } = await adminClient
        .from('alumni_registry')
        .upsert(rows, { onConflict: 'student_number' });

      if (error) {
        return NextResponse.json({
          success: false,
          error: error.message,
        }, { status: 500 });
      }

      await adminClient.from('admin_audit_logs').insert({
        actor_id: adminContext.userId,
        target_id: null,
        action: 'upload_alumni_registry',
        metadata: {
          rowCount: rows.length,
          parseErrorCount: parseResult.errors.length,
          fileName: file.name,
        },
      });

      return NextResponse.json({
        success: true,
        result: {
          inserted: rows.length,
          skipped: 0,
          errors: parseResult.errors,
        },
      });
    }

    return NextResponse.json({ success: false, error: 'Geçersiz işlem.' }, { status: 400 });
  } catch (error) {
    console.error('CSV upload error:', error);
    return NextResponse.json({ success: false, error: 'Sunucu hatası.' }, { status: 500 });
  }
}
