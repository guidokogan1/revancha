const CAS = "local c=redis.call('GET',KEYS[1]) if c==false or cjson.decode(c).v==tonumber(ARGV[1]) then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1 end return 0";
const JUNTA = "local n=tonumber(ARGV[1]) for i=1,n do if (redis.call('GET',KEYS[i]) or '')~=ARGV[i+1] then return 0 end end for _,c in ipairs(cjson.decode(ARGV[n+2])) do redis.call(unpack(c)) end return 1";
const COLA = `local now=tonumber(ARGV[1]) local me=ARGV[2] local mine=cjson.decode(ARGV[3]) local code=ARGV[4]
local function held(id) local v=redis.call('HGET',KEYS[2],id) if not v then return nil end local h=cjson.decode(v) if now-h.at>900000 then return nil end return h end
local h=held(me) if h then redis.call('HDEL',KEYS[1],me) return {'sala',h.code,tostring(now-h.at)} end
local q=redis.call('HGETALL',KEYS[1]) local old,best,gap
for i=1,#q,2 do local e=cjson.decode(q[i+1]) if now-e.at>8000 then redis.call('HDEL',KEYS[1],q[i]) elseif q[i]==me then old=e end q[i+1]=e end
mine.at=now mine.id=me mine.desde=old and old.desde or now
for i=1,#q,2 do local e=q[i+1] if q[i]~=me and now-e.at<=8000 then local wait=now-math.min(mine.desde,e.desde) local d=math.abs(e.level-mine.level) local met=0 if mine.vs then for _,id in ipairs(mine.vs) do if id==q[i] then met=met+1 end end end if met<2 and (met==0 or wait>=12000) and (d==0 or wait>=6000 or (wait>=3000 and d<=2)) and (not gap or d<gap) and not held(q[i]) then best=e gap=d end end end
if best then local seat=cjson.encode({code=code,at=now}) redis.call('HSET',KEYS[2],me,seat,best.id,seat) redis.call('HDEL',KEYS[1],me,best.id) return {'par',cjson.encode(best),code} end
redis.call('HSET',KEYS[1],me,cjson.encode(mine)) return {'espera','',''}`;
const env = (...names) => names.map((name) => process.env[name]).find(Boolean);
export const banco = () => {
  const url = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL'), token = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN'); if (!url || !token) return null;
  const all = async (list) => {
    if (!list.length) return []; const reply = await fetch(`${url.replace(/\/$/, '')}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(list), signal: AbortSignal.timeout(6000) });
    if (!reply.ok) throw new Error(`store ${reply.status} ${(await reply.text()).slice(0, 200)}`); return (await reply.json()).map((one) => { if (one.error) throw new Error(one.error); return one.result; });
  };
  const one = async (...command) => (await all([command]))[0], parse = (text) => (text ? JSON.parse(text) : null);
  return { all, one, sal: token, corre: Number(process.env.COPA_CORRE) || 0, busca: (now, id, mine, code, line = 'cola') => one('EVAL', COLA, 2, line, 'enjuego', now, id, JSON.stringify(mine), code), raw: async (...keys) => one('MGET', ...keys),
    junta: async (seen, list) => { const keys = Object.keys(seen), more = [...new Set(list.map(([, key]) => key))].filter((key) => !(key in seen)); return (await one('EVAL', JUNTA, keys.length + more.length, ...keys, ...more, keys.length, ...keys.map((key) => seen[key] ?? ''), JSON.stringify(list.map((row) => row.map(String))))) == 1; },
    read: async (...keys) => (keys.length ? (await one('MGET', ...keys)).map(parse) : []), swap: async (key, v, value, seconds) => (await one('EVAL', CAS, 1, key, v, JSON.stringify(value), seconds)) == 1 };
};
