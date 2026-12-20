// Made-up Firebase sign-ins with real signatures, for tests of the whole Worker.
const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
export const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
export const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
export const sec = () => Math.floor(Date.now() / 1000);
export const token = async (c = {}, h = {}) => {
  const a = enc({ alg: 'RS256', kid: 'k1', ...h }) + '.' + enc({ aud: 'proj', iss: 'https://securetoken.google.com/proj', sub: 'stu', exp: sec() + 3000, iat: sec() - 10, auth_time: sec() - 10, email_verified: true, ...c });
  return a + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, Buffer.from(a))).toString('base64url');
};
