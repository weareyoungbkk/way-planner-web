// Called once a day by the Vercel cron job (vercel.json) so the free database sees regular use.
// public_info() is the same read-only call the staff page makes; nothing from it is returned here.
module.exports = async (req, res) => {
  try {
    const r = await fetch('https://koouymfadpsukmjzyjwm.supabase.co/rest/v1/rpc/public_info', {
      method: 'POST', headers: { apikey: 'sb_publishable_rbs8adlCKmdzB39L-CpzhA_btQzlUD5', 'Content-Type': 'application/json' }, body: '{}'
    });
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, database: r.status, at: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ ok: false, at: new Date().toISOString() });
  }
};
