/* Sends one sign-in code. Which service is used depends on the secrets set in Cloudflare: RESEND_KEY or BREVO_KEY, with MAIL_FROM as "Fawazeer <login@your-domain>". */
export const canMail = env => !!((env.RESEND_KEY || env.BREVO_KEY) && env.MAIL_FROM);
const T = {
  ar: { s: c => `${c} كود الدخول على فوازير`, h: "كود الدخول", p: "اكتبه في اللعبة. الكود شغال 10 دقايق ولمرة واحدة.", n: "مطلبتش كود؟ سيب الرسالة دي، ومحدش هيقدر يدخل من غيره.", d: "rtl" },
  en: { s: c => `${c} is your Fawazeer sign-in code`, h: "Your sign-in code", p: "Type it in the game. It works once, for 10 minutes.", n: "Didn't ask for a code? Ignore this email. Nobody can get in without it.", d: "ltr" }
};
export async function sendCode(env, to, code, lang) {
  const t = T[lang], text = `${t.h}: ${code}\n\n${t.p}\n${t.n}\n\nfawazeer.pages.dev`;
  const html = `<!DOCTYPE html><html lang="${lang}" dir="${t.d}"><body style="margin:0;padding:24px 12px;background:#0b2266;font-family:Tahoma,Arial,sans-serif"><table role="presentation" align="center" width="100%" style="max-width:440px;background:#061444;border:3px solid #ffc83d;border-radius:20px"><tr><td style="padding:28px 20px;text-align:center;color:#fff7e6"><div style="font-size:30px;font-weight:bold;color:#ffc83d">${lang === "ar" ? "فوازير" : "Fawazeer"}</div><div style="font-size:17px;margin:14px 0 10px">${t.h}</div><div dir="ltr" style="font-size:38px;font-weight:bold;letter-spacing:8px;background:#0b2266;border-radius:14px;padding:14px 6px;color:#2ee6a0">${code}</div><p style="font-size:15px;line-height:1.7;margin:16px 0 6px">${t.p}</p><p style="font-size:13px;line-height:1.7;margin:0;color:#b8c4ef">${t.n}</p></td></tr></table></body></html>`;
  const m = env.MAIL_FROM.match(/^(.*?)\s*<(.+)>$/) || [0, "Fawazeer", env.MAIL_FROM];
  const r = env.RESEND_KEY
    ? await fetch(env.MAIL_URL || "https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + env.RESEND_KEY, "content-type": "application/json" }, body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject: t.s(code), text, html }) })
    : await fetch(env.MAIL_URL || "https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": env.BREVO_KEY, "content-type": "application/json" }, body: JSON.stringify({ sender: { name: m[1], email: m[2] }, to: [{ email: to }], subject: t.s(code), textContent: text, htmlContent: html }) });
  if (!r.ok) { console.error("mail", r.status, (await r.text()).slice(0, 300)); return false; }
  return true;
}
