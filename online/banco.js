const CAS = "local c=redis.call('GET',KEYS[1]) if c==false or cjson.decode(c).v==tonumber(ARGV[1]) then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1 end return 0";
const env = (...names) => names.map((name) => process.env[name]).find(Boolean);
export const banco = () => {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL'), token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN'); if (!url || !token) return null;
  const all = async (list) => {
    if (!list.length) return []; const reply = await fetch(`${url.replace(/\/$/, '')}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(list), signal: AbortSignal.timeout(6000) });
    if (!reply.ok) throw new Error(`store ${reply.status}`); return (await reply.json()).map((one) => { if (one.error) throw new Error(one.error); return one.result; });
  };
  const one = async (...command) => (await all([command]))[0], parse = (text) => (text ? JSON.parse(text) : null);
  return { all, one, read: async (...keys) => (keys.length ? (await one('MGET', ...keys)).map(parse) : []), swap: async (key, v, value, seconds) => (await one('EVAL', CAS, 1, key, v, JSON.stringify(value), seconds)) == 1 };
};
