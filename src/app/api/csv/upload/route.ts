import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { parseAlumniCSV } from '@/lib/csv-parser';
import { repairTurkishText } from '@/lib/turkish-text';
import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function POST(request: NextRequest) {
  try {
    // Verify admin role
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const action = formData.get('action') as string;

    if (!file) {
      return NextResponse.json({ success: false, error: 'Dosya bulunamadı.' }, { status: 400 });
    }

    // Read file
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as unknown[][];

    // Parse CSV data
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
      let inserted = 0;
      let skipped = 0;
      const uploadErrors: { row: number; message: string }[] = [];

      for (const row of parseResult.success) {
        const fullName = repairTurkishText(row.fullName).toLocaleUpperCase('tr-TR');
        const fieldOfStudy = repairTurkishText(row.fieldOfStudy);

        const { error } = await adminClient
          .from('alumni_registry')
          .upsert(
            {
              sequence_number: row.sequenceNumber,
              student_number: row.studentNumber,
              full_name: fullName,
              field_of_study: fieldOfStudy || null,
              graduation_year: row.graduationYear,
              uploaded_by: user.id,
            },
            { onConflict: 'student_number' }
          );

        if (error) {
          if (error.code === '23505') {
            skipped++;
          } else {
            uploadErrors.push({ row: row.sequenceNumber, message: error.message });
          }
        } else {
          inserted++;
        }
      }

      return NextResponse.json({
        success: true,
        result: {
          inserted,
          skipped,
          errors: [...parseResult.errors, ...uploadErrors],
        },
      });
    }

    return NextResponse.json({ success: false, error: 'Geçersiz işlem.' }, { status: 400 });
  } catch (error) {
    console.error('CSV upload error:', error);
    return NextResponse.json({ success: false, error: 'Sunucu hatası.' }, { status: 500 });
  }
}
