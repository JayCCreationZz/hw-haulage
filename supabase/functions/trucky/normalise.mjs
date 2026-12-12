// Paths are configured server-side after verifying an authorised company sample.
// Only cumulative job fields are accepted. Planned distance never counts as driven.
const get = (obj,path) => path?.split('.').reduce((v,k) =>
  v != null && Object.hasOwn(v,k) ? v[k] : undefined, obj);

function id(v) {
  if (!(typeof v === 'string' || Number.isSafeInteger(v)) || !/^[0-9]{1,20}$/.test(String(v)))
    throw Error('Invalid ID');
  return String(v);
}

function number(v,integer=false) {
  if (v == null) return null;
  if (typeof v==='string' && /^[0-9]+(\.[0-9]+)?$/.test(v)) v=Number(v);
  if (!Number.isFinite(v) || v<0 || v>1e9 || (integer && !Number.isInteger(v)))
    throw Error('Invalid quantity');
  return v;
}

export function normalise(body,map) {
  const stage=body.event ?? body.type;
  if (!['job_created','job_completed','job_cancelled','job_deleted'].includes(stage)) return null;
  const d=body.data;
  if (id(get(d,map.company))!=='17351') throw Error('Company mismatch');
  const job={stage,id:id(d.id),driver:id(get(d,map.driver))};
  if (stage==='job_deleted'||stage==='job_cancelled') return job;
  const cities=[d.source_city_name,d.destination_city_name];
  job.route=cities.every(x=>typeof x==='string' && x.length<=100) ? cities.join(' → ') : null;
  const game=get(d,map.game);
  job.game=['ETS2','ATS'].includes(game) ? game : null;
  if (map.distance?.split('.').includes('planned_distance')) throw Error('Planned distance');
  const distance=number(get(d,map.distance));
  const unit=get(d,map.unit) ?? map.fixedUnit;
  const factor={mi:1,km:1/1.609344,m:1/1609.344};
  job.miles=distance!==null && Object.hasOwn(factor,unit)
    ? Math.round(distance*factor[unit]*100)/100 : null;
  job.infractions=number(get(d,map.infractions),true);
  const currency=get(d,map.currency) ?? map.fixedCurrency;
  if (['GBP','EUR','USD'].includes(currency) && ['minor','major'].includes(map.scale)) {
    job.currency=currency;
    job.costs={};
    for (const key of ['fuel','tolls','repairs','fines','other']) {
      const amount=number(get(d,map.costs?.[key]),map.scale==='minor');
      if (amount!==null) job.costs[key]=Math.round(amount*(map.scale==='major'?100:1));
    }
  }
  return job;
}
