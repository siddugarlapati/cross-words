import { supabase } from './supabaseClient';

export const emailService = {
  async sendStudentReceipt(responseId: string): Promise<boolean> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return false;
      const response = await fetch('/api/assessment-email', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ responseId }),
      });
      return response.ok;
    } catch {
      return false;
    }
  },
};
