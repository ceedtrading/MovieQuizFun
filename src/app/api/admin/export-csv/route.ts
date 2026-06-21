import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: Request) {
  try {
    // 1. Authenticate user and verify admin rights
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response('Unauthorized', { status: 401 });
    }

    // Verify is_admin in profile
    const { data: profile, error: dbError } = await supabase
      .from('mq_profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (dbError || !profile || !profile.is_admin) {
      return new Response('Forbidden', { status: 403 });
    }

    // 2. Parse language parameters
    const { searchParams } = new URL(request.url);
    const langParam = searchParams.get('lang') || 'hu';
    const lang: 'hu' | 'en' = (langParam === 'en' || langParam === 'hu') ? langParam : 'hu';

    // 3. Fetch questions and categories from DB
    const { data: dbQuestions, error: qError } = await supabase
      .from('mq_questions')
      .select(`
        id,
        difficulty,
        points,
        question_text,
        options,
        correct_option_index,
        mq_categories (
          name
        )
      `)
      .order('id');

    if (qError) {
      console.error('Error fetching questions for CSV export:', qError);
      return NextResponse.json({ error: qError.message }, { status: 500 });
    }

    // 4. Generate CSV contents
    const escapeCSV = (text: string) => {
      if (!text) return '""';
      const escaped = text.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const headers = [
      'Question',
      'Option_A',
      'Option_B',
      'Option_C',
      'Option_D',
      'Correct_Answer',
      'Category',
      'Difficulty',
      'Points',
      'Time_Limit_Seconds'
    ];

    const rows = (dbQuestions || []).map((q: any) => {
      // Safely access properties, matching localized JSONB schema
      const questionText = q.question_text?.[lang] || q.question_text?.en || '';
      const opts = q.options?.[lang] || q.options?.en || ['', '', '', ''];
      const correctIdx = typeof q.correct_option_index === 'number' ? q.correct_option_index : 0;
      const correctOptionText = opts[correctIdx] || '';
      
      // Get category name
      const categoryName = q.mq_categories?.name?.[lang] || q.mq_categories?.name?.en || 'General';

      return [
        escapeCSV(questionText),
        escapeCSV(opts[0] || ''),
        escapeCSV(opts[1] || ''),
        escapeCSV(opts[2] || ''),
        escapeCSV(opts[3] || ''),
        escapeCSV(correctOptionText),
        escapeCSV(categoryName),
        escapeCSV(q.difficulty),
        (q.points || 10).toString(),
        '15' // Time limit seconds placeholder for TikTok bulk template
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\r\n');

    // Add Byte Order Mark (BOM) for correct parsing of Hungarian accents in Excel/Canva
    const BOM = '\uFEFF';
    const csvBlob = BOM + csvContent;

    return new Response(csvBlob, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="moviequiz_questions_${lang}.csv"`
      }
    });

  } catch (err: any) {
    console.error('Unexpected CSV export error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
