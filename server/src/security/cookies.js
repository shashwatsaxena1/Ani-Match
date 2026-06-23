export function parseCookies(req) {
  const header = req.headers.cookie || '';
  return Object.fromEntries(
    header
      .split(';')
      .map(part => part.trim())
      .filter(Boolean)
      .map(part => {
        const index = part.indexOf('=');
        if (index === -1) return [part, ''];
        return [decodeURIComponent(part.slice(0, index)), decodeURIComponent(part.slice(index + 1))];
      })
  );
}

function cookieFlags() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `Path=/; HttpOnly; SameSite=Lax${secure}`;
}

export function setAuthCookies(res, { accessToken, refreshToken }) {
  const accessMaxAge = Number(process.env.ACCESS_TOKEN_MAX_AGE_SECONDS) || 15 * 60;
  const refreshMaxAge = Number(process.env.REFRESH_TOKEN_MAX_AGE_SECONDS) || 30 * 24 * 60 * 60;
  res.setHeader('Set-Cookie', [
    `animatch_access=${encodeURIComponent(accessToken)}; Max-Age=${accessMaxAge}; ${cookieFlags()}`,
    `animatch_refresh=${encodeURIComponent(refreshToken)}; Max-Age=${refreshMaxAge}; ${cookieFlags()}`
  ]);
}

export function clearAuthCookies(res) {
  res.setHeader('Set-Cookie', [
    `animatch_access=; Max-Age=0; ${cookieFlags()}`,
    `animatch_refresh=; Max-Age=0; ${cookieFlags()}`
  ]);
}
