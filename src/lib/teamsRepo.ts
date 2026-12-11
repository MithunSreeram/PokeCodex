import { supabase } from './supabase';
import type { Team } from '../store/teamStore';

// Cloud persistence for teams. Each row stores the full Team object as JSONB,
// keyed by (user_id, local_id) so the client's nanoid stays the identity.
// RLS guarantees a user only ever reads/writes their own rows.

interface TeamRow {
  local_id: string;
  name: string;
  format: string;
  data: Team;
  updated_at: string;
}

function requireClient() {
  if (!supabase) throw new Error('Cloud sync is not configured.');
  return supabase;
}

/** Pull every team the signed-in user has in the cloud. */
export async function pullTeams(): Promise<Team[]> {
  const db = requireClient();
  const { data, error } = await db
    .from('teams')
    .select('local_id,name,format,data,updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as TeamRow[]).map(r => r.data);
}

/** Upsert one team (insert or update by user_id + local_id). user_id is filled server-side via default auth.uid(). */
export async function upsertTeam(team: Team): Promise<void> {
  const db = requireClient();
  const { data: auth } = await db.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error('Not signed in.');
  const { error } = await db.from('teams').upsert(
    { user_id: uid, local_id: team.id, name: team.name, format: team.format, data: team },
    { onConflict: 'user_id,local_id' },
  );
  if (error) throw new Error(error.message);
}

/** Push an array of local teams to the cloud (upsert each). */
export async function pushTeams(teams: Team[]): Promise<void> {
  const db = requireClient();
  const { data: auth } = await db.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error('Not signed in.');
  if (teams.length === 0) return;
  const rows = teams.map(t => ({ user_id: uid, local_id: t.id, name: t.name, format: t.format, data: t }));
  const { error } = await db.from('teams').upsert(rows, { onConflict: 'user_id,local_id' });
  if (error) throw new Error(error.message);
}

/** Delete one team from the cloud by its local id. */
export async function deleteCloudTeam(localId: string): Promise<void> {
  const db = requireClient();
  const { error } = await db.from('teams').delete().eq('local_id', localId);
  if (error) throw new Error(error.message);
}
