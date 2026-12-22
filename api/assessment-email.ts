import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { sendAssessmentReceipt } from './_receiptPolicy.js';

const domainList = (value?: string) => (value ?? '').split(',').map(d => d.trim().toLowerCase()).filter(Boolean);
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const key = process.env.RESEND_API_KEY;
  const sender = process.env.RESEND_FROM_EMAIL;
  const config = {
    enabled: process.env.ASSESSMENT_RECEIPTS_ENABLED === 'true' && Boolean(url && anonKey && key && sender),
    facultyDomains: domainList(process.env.RECEIPT_FACULTY_DOMAINS),
    studentDomains: domainList(process.env.RECEIPT_STUDENT_DOMAINS),
  };
  // Use the caller's own JWT under RLS; do not use a service-role token.
  const userClient = (token: string) => createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const result = await sendAssessmentReceipt(req.method, req.headers.authorization, req.body, config, {
    async authenticate(token) {
      const { data, error } = await userClient(token).auth.getUser(token);
      if (error || !data.user || !data.user.email) return null;
      return { id: data.user.id, email: data.user.email, verified: Boolean(data.user.email_confirmed_at) };
    },
    async findReceipt(token, responseId) {
      const client = userClient(token);
      const { data: response, error } = await client.from('responses')
        .select('id, assessment_id, student_email').eq('id', responseId).maybeSingle();
      if (error || !response) return null;
      const { data: assessment, error: assessmentError } = await client.from('assessments')
        .select('id, faculty_id').eq('id', response.assessment_id).maybeSingle();
      if (assessmentError || !assessment) return null;
      return { id: response.id, assessmentId: assessment.id, ownerId: assessment.faculty_id,
               studentEmail: response.student_email };
    },
    async send(message) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
                   'Idempotency-Key': message.idempotencyKey },
        body: JSON.stringify({ from: sender, to: [message.to], subject: message.subject, text: message.text }),
        signal: AbortSignal.timeout(10000),
      });
      return r.ok;
    },
  });
  return res.status(result.status).json(result.body);
}
