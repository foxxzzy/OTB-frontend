import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClubAffiliation, ClubMemberInfo } from './clubApiTypes';
import { refreshClubAffiliation } from './clubRepository';
import { getErrorMessage } from '@/lib/supabase/dataErrors';

/** Keep cached rows visible while checking at most two applicants at a time. */
export function useRequestAffiliations(clubId: string, clubCode: string | null, members: ClubMemberInfo[] | undefined, enabled: boolean) {
  const [updates, setUpdates] = useState<Record<string, ClubAffiliation>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState<Record<string, boolean>>({});
  const mounted = useRef(false);
  const active = useRef(new Map<string, Promise<void>>());
  const currentMembers = useRef(members);
  currentMembers.current = members;
  const keyFor = (member: ClubMemberInfo) => `${clubId}:${clubCode}:${member.id}:${member.ecfCode}`;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const check = useCallback(async (profileId: string) => {
    const member = currentMembers.current?.find(candidate => candidate.id === profileId);
    if (!member) return;
    const key = `${clubId}:${clubCode}:${member.id}:${member.ecfCode}`;
    if (active.current.has(key)) return active.current.get(key);
    const job = (async () => {
      setChecking(current => ({ ...current, [key]: true }));
      setErrors(current => ({ ...current, [key]: '' }));
      try {
        const result = await refreshClubAffiliation(clubId, profileId);
        if (mounted.current) setUpdates(current => ({ ...current, [key]: result }));
      } catch (failure) {
        if (mounted.current) setErrors(current => ({ ...current, [key]: getErrorMessage(failure, 'Couldn’t check ECF clubs.') }));
      } finally {
        active.current.delete(key);
        if (mounted.current) setChecking(current => ({ ...current, [key]: false }));
      }
    })();
    active.current.set(key, job);
    return job;
  }, [clubId, clubCode]);
  useEffect(() => {
    if (!enabled || !members) return;
    let cancelled = false;
    const pending = members.filter(member => member.status === 'pending' && member.ecfCode && member.affiliation?.needsRefresh);
    let index = 0;
    const worker = async () => {
      while (!cancelled && index < pending.length) {
        const member = pending[index++];
        await check(member.id);
      }
    };
    void Promise.all([worker(), worker()]);
    return () => { cancelled = true; };
  }, [members, enabled, check]);
  return { retry: check, forMember: (member: ClubMemberInfo) => {
    const key = keyFor(member);
    const update = updates[key];
    const newer = update && Date.parse(update.checkedAt ?? '') > Date.parse(member.affiliation?.checkedAt ?? '1970-01-01');
    return { affiliation: newer ? update : member.affiliation, checking: checking[key], error: member.affiliation?.needsRefresh === false ? undefined : errors[key] };
  } };
}
