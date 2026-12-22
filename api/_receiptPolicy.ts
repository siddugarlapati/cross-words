// Pure policy and orchestration. The Vercel adapter supplies authenticated lookup
// and the provider; tests inject fakes and never contact live services.
export type ReceiptRecord = {
  id: string;
  assessmentId: string;
  ownerId: string | null;
  studentEmail: string | null;
};
export type VerifiedFaculty = { id: string; email: string; verified: boolean };
export type ReceiptMessage = { to: string; subject: string; text: string; idempotencyKey: string };
export type ReceiptDependencies = {
  authenticate: (token: string) => Promise<VerifiedFaculty | null>;
  findReceipt: (token: string, responseId: string) => Promise<ReceiptRecord | null>;
  send: (message: ReceiptMessage) => Promise<boolean>;
};
type ReceiptConfig = { enabled: boolean; facultyDomains: string[]; studentDomains: string[] };
type Result = { status: number; body: { message: string } };

const result = (status: number, message: string): Result => ({ status, body: { message } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function allowedInstitutionAddress(email: unknown, domains: string[]): email is string {
  if (typeof email !== 'string' || email.length > 200) return false;
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(email)) return false;
  const domain = email.split('@')[1].toLowerCase();
  return domains.some(d => d.trim().toLowerCase() === domain);
}

export async function sendAssessmentReceipt(
  method: string | undefined, authorization: unknown, body: unknown,
  config: ReceiptConfig, deps: ReceiptDependencies,
): Promise<Result> {
  if (method !== 'POST') return result(405, 'Method not allowed');
  if (!config.enabled || !config.facultyDomains.length || !config.studentDomains.length) {
    return result(503, 'Faculty receipt service is not configured');
  }
  if (typeof authorization !== 'string' || !/^Bearer [^\s]+$/.test(authorization) ||
      authorization.length > 8192) return result(401, 'Sign in required');
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 1 || !Object.prototype.hasOwnProperty.call(body, 'responseId')) {
    return result(400, 'Only responseId is accepted');
  }
  const responseId = (body as {responseId?: unknown}).responseId;
  if (typeof responseId !== 'string' || !UUID.test(responseId)) return result(400, 'Invalid responseId');
  const token = authorization.slice(7);
  try {
    const faculty = await deps.authenticate(token);
    if (!faculty?.verified) return result(401, 'Verified sign-in required');
    if (!allowedInstitutionAddress(faculty.email, config.facultyDomains)) {
      return result(403, 'Faculty institution not authorized');
    }
    const receipt = await deps.findReceipt(token, responseId);
    if (!receipt || receipt.id !== responseId || receipt.ownerId !== faculty.id) {
      // Avoid disclosing whether another faculty member's response exists.
      return result(404, 'Response not found');
    }
    if (!allowedInstitutionAddress(receipt.studentEmail, config.studentDomains)) {
      return result(422, 'Stored student email is outside the configured institution domains');
    }
    // Guest submissions currently contain client-provided grades and addresses.
    // Never send grades, names, roll numbers, or assessment titles in this notice.
    const accepted = await deps.send({
      to: receipt.studentEmail,
      subject: 'AutoCross-Edu assessment submission receipt',
      text: 'A submission was recorded in AutoCross-Edu. Please contact your course faculty to verify your result. This message does not certify any grade.',
      idempotencyKey: `assessment-receipt/${receipt.id}`,
    });
    return accepted ? result(200, 'Receipt accepted for sending') : result(502, 'Receipt could not be accepted');
  } catch {
    return result(503, 'Receipt service unavailable');
  }
}
