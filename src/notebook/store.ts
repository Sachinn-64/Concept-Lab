import { isSnapshot, validId, type Snapshot } from '../lab/model.ts';

export type Store = {key:string;entries:Snapshot[];pending:string[];removed:string[];local:boolean};
export function validStore(s:Store) {
  return typeof s?.key==='string' && /^[a-f0-9]{64}$/.test(s.key) && typeof s.local==='boolean'
    && Array.isArray(s.entries) && s.entries.every(isSnapshot)
    && Array.isArray(s.pending) && s.pending.every(validId) && Array.isArray(s.removed) && s.removed.every(validId);
}
export function add(store:Store, entry:Snapshot):Store {
  return {...store,entries:[entry,...store.entries],pending:[entry.id,...store.pending]};
}
export function discard(store:Store,id:string):Store {
  return {...store,entries:store.entries.filter(e=>e.id!==id),
    pending:store.pending.filter(k=>k!==id), removed:[...store.removed,id]};
}
export function batchFor(store:Store) {
  // Drain deletes first so that a full notebook can accept new entries.
  const remove = store.removed.slice(0,200);
  const put = store.removed.length>remove.length ? [] : store.entries.filter(e=>store.pending.includes(e.id));
  return {put,remove};
}
export function acknowledge(current:Store,sent:ReturnType<typeof batchFor>,remote:Snapshot[]):Store {
  // The user can save or delete again while a request is in flight.
  const pending=current.pending.filter(id=>!sent.put.some(e=>e.id===id));
  const removed=current.removed.filter(id=>!sent.remove.includes(id));
  const fresh=current.entries.filter(e=>pending.includes(e.id));
  const entries=[...fresh,...remote.filter(e=>!removed.includes(e.id)&&!pending.includes(e.id))];
  return {...current,entries,pending,removed};
}
