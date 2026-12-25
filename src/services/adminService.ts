import { invokeEdgeFunction, supabase } from '../lib/supabase';
import { extractSpreadsheetId } from '../lib/sheetSyncUtils';
import type {
  AdminParticipantRow,
  AnnouncementRecord,
  AttendanceRecord,
  AuditLogRecord,
  DistributionRecord,
  EventEdition,
  EventSettings,
  FaqRecord,
  GalleryAlbumRecord,
  GalleryItemRecord,
  GuidelineRecord,
  OrganizerRecord,
  ParticipantResponseRecord,
  ParticipantStatus,
  PassStatus,
  RecordEnvironment,
  RegistrationFieldConfig,
  RegistrationMode,
  RouteStopRecord,
  ScheduleItemRecord,
  SheetSyncJobRecord,
  SheetSyncSummary,
  StaffRole,
  StaffWithRole,
} from '../types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }
  return supabase;
}

export async function writeAuditLog(params: {
  eventId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  const client = requireClient();
  const { data: userRes } = await client.auth.getUser();
  const actorId = userRes.user?.id ?? null;
  let actorRole: string | null = null;
  if (actorId) {
    const { data: roleRow } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', actorId)
      .maybeSingle();
    actorRole = roleRow?.role ?? null;
  }

  await client.from('audit_logs').insert({
    event_id: params.eventId ?? null,
    actor_id: actorId,
    actor_role: actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    details: params.details ?? {},
  });
}

// ============================================================================
// Annual Event Editions
// ============================================================================

export async function fetchAllEvents(): Promise<EventEdition[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('events')
    .select('*')
    .order('edition_year', { ascending: false });
  if (error) throw error;
  return (data ?? []) as EventEdition[];
}

export async function updateEventEdition(
  eventId: string,
  updates: Partial<EventEdition>
): Promise<EventEdition> {
  const client = requireClient();

  if (updates.is_current === true) {
    await client.from('events').update({ is_current: false }).neq('id', eventId);
  }

  const { data, error } = await client
    .from('events')
    .update(updates)
    .eq('id', eventId)
    .select('*')
    .single();
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: 'event_updated',
    entityType: 'events',
    entityId: eventId,
    details: updates as Record<string, unknown>,
  });

  return data as EventEdition;
}

export async function createBlankEdition(payload: {
  slug: string;
  edition_year: number;
  edition_label_mr: string;
  edition_label_en: string;
  title_mr: string;
  title_en: string;
  tagline_mr: string;
  tagline_en: string;
  pass_code_prefix: string;
}): Promise<EventEdition> {
  const client = requireClient();
  const { data: userRes } = await client.auth.getUser();

  const { data, error } = await client
    .from('events')
    .insert({
      ...payload,
      event_date: null,
      date_confirmed: false,
      registration_status: 'coming_soon',
      is_published: false,
      is_current: false,
      is_archived: false,
      created_by: userRes.user?.id ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;

  await client.from('event_settings').insert({
    event_id: data.id,
    organizer_name_mr: 'अपना फाउंडेशन, ऐरोली',
    organizer_name_en: 'Apna Foundation, Airoli',
    contact_location_mr: 'ऐरोली, नवी मुंबई, महाराष्ट्र',
    contact_location_en: 'Airoli, Navi Mumbai, Maharashtra',
  });

  await writeAuditLog({
    eventId: data.id,
    action: 'edition_created',
    entityType: 'events',
    entityId: data.id,
    details: { edition_year: payload.edition_year },
  });

  return data as EventEdition;
}

export async function cloneEventEdition(params: {
  sourceEventId: string;
  slug: string;
  editionYear: number;
  editionLabelMr: string;
  editionLabelEn: string;
  titleMr: string;
  titleEn: string;
  passCodePrefix: string;
  copySettings: boolean;
  copyFields: boolean;
  copyRoute: boolean;
  copySchedule: boolean;
  copyGuidelines: boolean;
  copyFaqs: boolean;
  copyOrganizers: boolean;
}): Promise<string> {
  const client = requireClient();
  const { data, error } = await client.rpc('clone_event_edition', {
    p_source_event_id: params.sourceEventId,
    p_slug: params.slug,
    p_edition_year: params.editionYear,
    p_edition_label_mr: params.editionLabelMr,
    p_edition_label_en: params.editionLabelEn,
    p_title_mr: params.titleMr,
    p_title_en: params.titleEn,
    p_pass_code_prefix: params.passCodePrefix,
    p_copy_settings: params.copySettings,
    p_copy_fields: params.copyFields,
    p_copy_route: params.copyRoute,
    p_copy_schedule: params.copySchedule,
    p_copy_guidelines: params.copyGuidelines,
    p_copy_faqs: params.copyFaqs,
    p_copy_organizers: params.copyOrganizers,
  });
  if (error) throw error;
  return data as string;
}

// ============================================================================
// Settings & Content Tables (strictly scoped by event_id)
// ============================================================================

export async function fetchEventSettings(eventId: string): Promise<EventSettings | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('event_settings')
    .select('*')
    .eq('event_id', eventId)
    .maybeSingle();
  if (error) throw error;
  return data as EventSettings | null;
}

export async function upsertEventSettings(
  eventId: string,
  updates: Partial<EventSettings>
): Promise<EventSettings> {
  const client = requireClient();
  const { data, error } = await client
    .from('event_settings')
    .upsert({ ...updates, event_id: eventId }, { onConflict: 'event_id' })
    .select('*')
    .single();
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: 'event_settings_updated',
    entityType: 'event_settings',
    entityId: data.id,
  });

  return data as EventSettings;
}

export async function fetchEditionContent<T>(
  table:
    | 'registration_fields'
    | 'announcements'
    | 'gallery'
    | 'organizers'
    | 'event_schedule'
    | 'route_stops'
    | 'guidelines'
    | 'faqs',
  eventId: string,
  orderBy = 'display_order'
): Promise<T[]> {
  const client = requireClient();
  const { data, error } = await client
    .from(table)
    .select('*')
    .eq('event_id', eventId)
    .order(orderBy, { ascending: orderBy !== 'published_at' });
  if (error) throw error;
  return (data ?? []) as T[];
}

export async function saveEditionRow<T extends { id?: string }>(
  table:
    | 'registration_fields'
    | 'announcements'
    | 'gallery'
    | 'organizers'
    | 'event_schedule'
    | 'route_stops'
    | 'guidelines'
    | 'faqs',
  eventId: string,
  row: Partial<T> & { id?: string }
): Promise<T> {
  const client = requireClient();
  const { id, ...rest } = row;

  const payload = rest as Record<string, unknown>;
  const result = id
    ? await client.from(table).update(payload).eq('id', id).eq('event_id', eventId).select('*').single()
    : await client
        .from(table)
        .insert({ ...payload, event_id: eventId })
        .select('*')
        .single();

  if (result.error) throw result.error;

  await writeAuditLog({
    eventId,
    action: id ? `${table}_updated` : `${table}_created`,
    entityType: table,
    entityId: result.data.id,
  });

  return result.data as T;
}

export async function deleteEditionRow(
  table:
    | 'registration_fields'
    | 'announcements'
    | 'gallery'
    | 'organizers'
    | 'event_schedule'
    | 'route_stops'
    | 'guidelines'
    | 'faqs',
  eventId: string,
  id: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from(table).delete().eq('id', id).eq('event_id', eventId);
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: `${table}_deleted`,
    entityType: table,
    entityId: id,
  });
}

// ============================================================================
// Media Uploads (Supabase Storage bucket: padayatra-media)
// ============================================================================

export async function uploadEventMedia(
  eventId: string,
  folder: 'gallery' | 'organizers' | 'posters' | 'assets',
  file: File
): Promise<{ publicUrl: string; storagePath: string }> {
  const client = requireClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(ext) ? ext : 'jpg';
  const path = `${eventId}/${folder}/${crypto.randomUUID()}.${safeExt}`;

  const { error } = await client.storage.from('padayatra-media').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;

  const { data } = client.storage.from('padayatra-media').getPublicUrl(path);
  return { publicUrl: data.publicUrl, storagePath: path };
}

export async function deleteEventMedia(
  storagePath: string,
  bucket: 'padayatra-media' | 'padayatra-gallery-private' = 'padayatra-media'
): Promise<void> {
  const client = requireClient();
  await client.storage.from(bucket).remove([storagePath]);
}

export async function fetchGalleryAlbums(eventId: string): Promise<GalleryAlbumRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('gallery_albums')
    .select('*')
    .eq('event_id', eventId)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as GalleryAlbumRecord[];
}

export async function saveGalleryAlbum(
  eventId: string,
  row: Partial<GalleryAlbumRecord> & { id?: string }
): Promise<GalleryAlbumRecord> {
  const client = requireClient();
  const { id, ...rest } = row;
  const payload = rest as Record<string, unknown>;
  const result = id
    ? await client
        .from('gallery_albums')
        .update(payload)
        .eq('id', id)
        .eq('event_id', eventId)
        .select('*')
        .single()
    : await client
        .from('gallery_albums')
        .insert({ ...payload, event_id: eventId })
        .select('*')
        .single();
  if (result.error) throw result.error;
  await writeAuditLog({
    eventId,
    action: id ? 'gallery_album_updated' : 'gallery_album_created',
    entityType: 'gallery_albums',
    entityId: result.data.id,
  });
  return result.data as GalleryAlbumRecord;
}

export async function deleteGalleryAlbum(eventId: string, albumId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('gallery_albums')
    .delete()
    .eq('id', albumId)
    .eq('event_id', eventId);
  if (error) throw error;
  await writeAuditLog({
    eventId,
    action: 'gallery_album_deleted',
    entityType: 'gallery_albums',
    entityId: albumId,
  });
}

export async function uploadGalleryPhotoAsset(params: {
  eventId: string;
  eventYear: number;
  albumId: string | null;
  displayFile: File;
  thumbnailFile: File;
  isPublished: boolean;
  captionMr?: string | null;
  captionEn?: string | null;
  editionYearLabel?: string | null;
  isFeatured?: boolean;
  aspectRatio?: number | null;
  displayOrder: number;
}): Promise<GalleryItemRecord> {
  const client = requireClient();
  const bucket: 'padayatra-media' | 'padayatra-gallery-private' = params.isPublished
    ? 'padayatra-media'
    : 'padayatra-gallery-private';

  const uid = crypto.randomUUID();
  const yearSeg = String(params.eventYear || 'archive');
  const albumSeg = params.albumId || 'general';
  const displayPath = `gallery/${yearSeg}/${albumSeg}/${uid}.webp`;
  const thumbPath = `gallery/${yearSeg}/${albumSeg}/${uid}-thumb.webp`;

  const [upDisp, upThumb] = await Promise.all([
    client.storage.from(bucket).upload(displayPath, params.displayFile, {
      cacheControl: '3600',
      upsert: false,
      contentType: 'image/webp',
    }),
    client.storage.from(bucket).upload(thumbPath, params.thumbnailFile, {
      cacheControl: '3600',
      upsert: false,
      contentType: 'image/webp',
    }),
  ]);
  if (upDisp.error) throw upDisp.error;
  if (upThumb.error) {
    await client.storage.from(bucket).remove([displayPath]);
    throw upThumb.error;
  }

  const imageUrl = params.isPublished
    ? client.storage.from('padayatra-media').getPublicUrl(displayPath).data.publicUrl
    : `private://${displayPath}`;
  const thumbUrl = params.isPublished
    ? client.storage.from('padayatra-media').getPublicUrl(thumbPath).data.publicUrl
    : `private://${thumbPath}`;

  const { data: userRes } = await client.auth.getUser();
  const { data, error } = await client
    .from('gallery')
    .insert({
      event_id: params.eventId,
      album_id: params.albumId,
      event_year: params.eventYear,
      storage_bucket: bucket,
      storage_path: displayPath,
      thumbnail_storage_path: thumbPath,
      image_url: imageUrl,
      thumbnail_url: thumbUrl,
      alt_mr: params.captionMr?.trim() || 'पदयात्रा आठवण छायाचित्र',
      alt_en: params.captionEn?.trim() || 'Padayatra devotional photograph',
      caption_mr: params.captionMr?.trim() || null,
      caption_en: params.captionEn?.trim() || null,
      edition_year_label: params.editionYearLabel?.trim() || String(params.eventYear),
      is_featured: Boolean(params.isFeatured && params.isPublished),
      aspect_ratio: params.aspectRatio ?? null,
      is_published: params.isPublished,
      display_order: params.displayOrder,
      uploaded_by: userRes.user?.id ?? null,
    })
    .select('*')
    .single();

  if (error) {
    await client.storage.from(bucket).remove([displayPath, thumbPath]);
    throw error;
  }

  await writeAuditLog({
    eventId: params.eventId,
    action: 'gallery_photo_uploaded',
    entityType: 'gallery',
    entityId: data.id,
    details: { is_published: params.isPublished, bucket },
  });

  return data as GalleryItemRecord;
}

export async function setGalleryPhotoPublishedState(
  eventId: string,
  item: GalleryItemRecord,
  publish: boolean
): Promise<GalleryItemRecord> {
  const client = requireClient();
  const sourceBucket: 'padayatra-media' | 'padayatra-gallery-private' =
    item.storage_bucket === 'padayatra-gallery-private'
      ? 'padayatra-gallery-private'
      : 'padayatra-media';
  const targetBucket: 'padayatra-media' | 'padayatra-gallery-private' = publish
    ? 'padayatra-media'
    : 'padayatra-gallery-private';

  let nextImageUrl = item.image_url;
  let nextThumbUrl = item.thumbnail_url ?? null;

  if (sourceBucket !== targetBucket && item.storage_path) {
    const dispDl = await client.storage.from(sourceBucket).download(item.storage_path);
    if (dispDl.error) throw dispDl.error;

    const upDisp = await client.storage
      .from(targetBucket)
      .upload(item.storage_path, dispDl.data, {
        cacheControl: '3600',
        upsert: true,
        contentType: 'image/webp',
      });
    if (upDisp.error) throw upDisp.error;

    if (item.thumbnail_storage_path) {
      const thumbDl = await client.storage
        .from(sourceBucket)
        .download(item.thumbnail_storage_path);
      if (!thumbDl.error && thumbDl.data) {
        await client.storage
          .from(targetBucket)
          .upload(item.thumbnail_storage_path, thumbDl.data, {
            cacheControl: '3600',
            upsert: true,
            contentType: 'image/webp',
          });
      }
      nextThumbUrl = publish
        ? client.storage.from('padayatra-media').getPublicUrl(item.thumbnail_storage_path).data
            .publicUrl
        : `private://${item.thumbnail_storage_path}`;
    }

    nextImageUrl = publish
      ? client.storage.from('padayatra-media').getPublicUrl(item.storage_path).data.publicUrl
      : `private://${item.storage_path}`;

    const removeList = [item.storage_path, item.thumbnail_storage_path].filter(
      (p): p is string => Boolean(p)
    );
    await client.storage.from(sourceBucket).remove(removeList);
  }

  const { data, error } = await client
    .from('gallery')
    .update({
      is_published: publish,
      is_featured: publish ? Boolean(item.is_featured) : false,
      storage_bucket: targetBucket,
      image_url: nextImageUrl,
      thumbnail_url: nextThumbUrl,
    })
    .eq('id', item.id)
    .eq('event_id', eventId)
    .select('*')
    .single();
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: publish ? 'gallery_photo_published' : 'gallery_photo_unpublished',
    entityType: 'gallery',
    entityId: item.id,
  });

  return data as GalleryItemRecord;
}

export async function deleteGalleryPhotoFull(
  eventId: string,
  item: GalleryItemRecord
): Promise<void> {
  const client = requireClient();
  const bucket: 'padayatra-media' | 'padayatra-gallery-private' =
    item.storage_bucket === 'padayatra-gallery-private'
      ? 'padayatra-gallery-private'
      : 'padayatra-media';

  const paths = [item.storage_path, item.thumbnail_storage_path].filter(
    (p): p is string => Boolean(p)
  );
  if (paths.length > 0) {
    await client.storage.from(bucket).remove(paths).catch(() => undefined);
  }
  await deleteEditionRow('gallery', eventId, item.id);
}

export async function resolveAdminGalleryPreviewUrls(
  items: GalleryItemRecord[]
): Promise<Record<string, string>> {
  const client = requireClient();
  const map: Record<string, string> = {};
  const privItems = items.filter(
    (g) => g.storage_bucket === 'padayatra-gallery-private' && (g.thumbnail_storage_path || g.storage_path)
  );
  if (privItems.length === 0) return map;

  const paths = privItems.map((g) => (g.thumbnail_storage_path || g.storage_path)!);
  const { data } = await client.storage
    .from('padayatra-gallery-private')
    .createSignedUrls(paths, 3600);

  if (Array.isArray(data)) {
    data.forEach((entry, idx) => {
      const targetItem = privItems[idx];
      if (targetItem && entry.signedUrl) {
        map[targetItem.id] = entry.signedUrl;
      }
    });
  }
  return map;
}

// ============================================================================
// Participants, Attendance, Distributions & Analytics
// ============================================================================

export async function fetchParticipantsWithOperations(
  eventId: string,
  environment: RecordEnvironment = 'live'
): Promise<{
  participants: AdminParticipantRow[];
  attendance: AttendanceRecord[];
  distributions: DistributionRecord[];
  fields: RegistrationFieldConfig[];
}> {
  const client = requireClient();

  const [partRes, passRes, attRes, distRes, respRes, fieldsRes] = await Promise.all([
    client
      .from('participants')
      .select('*')
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .order('created_at', { ascending: false }),
    client
      .from('digital_passes')
      .select('participant_id, pass_status')
      .eq('event_id', eventId)
      .eq('record_environment', environment),
    client
      .from('attendance')
      .select('*')
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .order('checked_in_at', { ascending: false }),
    client
      .from('distributions')
      .select('*')
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .order('distributed_at', { ascending: false }),
    client.from('participant_responses').select('*').eq('event_id', eventId),
    client
      .from('registration_fields')
      .select('*')
      .eq('event_id', eventId)
      .order('display_order', { ascending: true }),
  ]);

  if (partRes.error) throw partRes.error;

  const passMap = new Map(
    ((passRes.data ?? []) as Array<{ participant_id: string; pass_status: PassStatus }>).map(
      (p) => [p.participant_id, p.pass_status]
    )
  );
  const attMap = new Map(
    ((attRes.data ?? []) as AttendanceRecord[]).map((a) => [a.participant_id, a.checked_in_at])
  );
  const badgeMap = new Map<string, string>();
  const couponMap = new Map<string, string>();
  for (const dist of (distRes.data ?? []) as DistributionRecord[]) {
    if (dist.item_type === 'badge') badgeMap.set(dist.participant_id, dist.distributed_at);
    if (dist.item_type === 'coupon') couponMap.set(dist.participant_id, dist.distributed_at);
  }
  const respMap = new Map<string, ParticipantResponseRecord[]>();
  for (const r of (respRes.data ?? []) as ParticipantResponseRecord[]) {
    const arr = respMap.get(r.participant_id) ?? [];
    arr.push(r);
    respMap.set(r.participant_id, arr);
  }

  const participants: AdminParticipantRow[] = (partRes.data ?? []).map((p) => ({
    ...(p as AdminParticipantRow),
    pass_status: passMap.get(p.id) ?? 'active',
    checked_in_at: attMap.get(p.id) ?? null,
    badge_distributed_at: badgeMap.get(p.id) ?? null,
    coupon_distributed_at: couponMap.get(p.id) ?? null,
    responses: respMap.get(p.id) ?? [],
  }));

  return {
    participants,
    attendance: (attRes.data ?? []) as AttendanceRecord[],
    distributions: (distRes.data ?? []) as DistributionRecord[],
    fields: (fieldsRes.data ?? []) as RegistrationFieldConfig[],
  };
}

export async function updateParticipantStatus(
  eventId: string,
  participantId: string,
  status: ParticipantStatus
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('participants')
    .update({ status })
    .eq('id', participantId)
    .eq('event_id', eventId);
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: 'participant_status_updated',
    entityType: 'participants',
    entityId: participantId,
    details: { status },
  });
}

export async function updateDigitalPassStatus(
  eventId: string,
  participantId: string,
  passStatus: PassStatus
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('digital_passes')
    .update({ pass_status: passStatus })
    .eq('participant_id', participantId)
    .eq('event_id', eventId);
  if (error) throw error;

  await writeAuditLog({
    eventId,
    action: 'digital_pass_status_updated',
    entityType: 'digital_passes',
    entityId: participantId,
    details: { pass_status: passStatus },
  });
}

export async function toggleBadgeDistribution(
  eventId: string,
  participantId: string,
  distributed: boolean,
  recordEnvironment: RecordEnvironment = 'live'
): Promise<void> {
  const client = requireClient();

  if (distributed) {
    const { data: userRes } = await client.auth.getUser();
    const userId = userRes.user?.id;
    if (!userId) {
      throw new Error('Staff session required to record badge distribution');
    }

    const { error } = await client.from('distributions').insert({
      event_id: eventId,
      participant_id: participantId,
      record_environment: recordEnvironment,
      item_type: 'badge',
      distributed_by: userId,
    });
    if (error && error.code !== '23505') {
      throw error;
    }

    await writeAuditLog({
      eventId,
      action: 'badge_distributed_manual',
      entityType: 'distributions',
      entityId: participantId,
      details: { record_environment: recordEnvironment },
    });
  } else {
    const { error } = await client
      .from('distributions')
      .delete()
      .eq('event_id', eventId)
      .eq('participant_id', participantId)
      .eq('item_type', 'badge');
    if (error) throw error;

    await writeAuditLog({
      eventId,
      action: 'badge_distribution_reverted',
      entityType: 'distributions',
      entityId: participantId,
      details: { record_environment: recordEnvironment },
    });
  }
}

// ============================================================================
// Staff & Audit Logs
// ============================================================================

export async function fetchStaffList(): Promise<StaffWithRole[]> {
  const client = requireClient();
  const [profilesRes, rolesRes] = await Promise.all([
    client.from('profiles').select('*').order('created_at', { ascending: false }),
    client.from('user_roles').select('*'),
  ]);
  if (profilesRes.error) throw profilesRes.error;

  const roleMap = new Map(
    ((rolesRes.data ?? []) as Array<{ user_id: string; role: StaffRole }>).map(
      (r) => [r.user_id, r.role]
    )
  );

  return (profilesRes.data ?? []).map((p) => ({
    ...(p as StaffWithRole),
    role: roleMap.get(p.id) ?? 'volunteer',
  }));
}

export async function fetchAuditLogs(eventId?: string): Promise<AuditLogRecord[]> {
  const client = requireClient();
  let query = client
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (eventId) {
    query = query.or(`event_id.eq.${eventId},event_id.is.null`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as AuditLogRecord[];
}

export async function adminManageStaff(
  payload: Record<string, unknown>,
  accessToken: string
) {
  return invokeEdgeFunction<{ ok: boolean; userId?: string }>(
    'admin-manage-users',
    payload,
    accessToken
  );
}

// ============================================================================
// Google Sheets Synchronization (Admin Only via Outbox & Edge Worker)
// ============================================================================

export async function fetchSheetSyncSummary(
  eventId: string,
  settings: EventSettings,
  environment: RecordEnvironment = 'live'
): Promise<SheetSyncSummary> {
  const client = requireClient();
  const [recentRes, syncedRes, pendingRes, failedRes] = await Promise.all([
    client
      .from('sheet_sync_jobs')
      .select('*')
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .order('created_at', { ascending: false })
      .limit(25),
    client
      .from('sheet_sync_jobs')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .eq('sync_status', 'synced'),
    client
      .from('sheet_sync_jobs')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .in('sync_status', ['pending', 'processing']),
    client
      .from('sheet_sync_jobs')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('record_environment', environment)
      .eq('sync_status', 'failed'),
  ]);

  if (recentRes.error) throw recentRes.error;

  const targetSpreadsheet =
    environment === 'test'
      ? settings.gsheet_test_spreadsheet_id || settings.gsheet_spreadsheet_id
      : settings.gsheet_spreadsheet_id;
  const cleanId = extractSpreadsheetId(targetSpreadsheet);
  return {
    connected: Boolean(settings.gsheet_enabled && cleanId),
    gsheetEnabled: Boolean(settings.gsheet_enabled),
    spreadsheetId: cleanId || null,
    worksheetName:
      environment === 'test'
        ? settings.gsheet_test_worksheet_name || 'TEST_Registrations'
        : settings.gsheet_worksheet_name || 'Registrations',
    summaryWorksheet:
      environment === 'test'
        ? settings.gsheet_test_summary_worksheet || 'TEST_Event Summary'
        : settings.gsheet_summary_worksheet || 'Event Summary',
    lastSyncAt: settings.gsheet_last_sync_at ?? null,
    syncedCount: syncedRes.count ?? 0,
    pendingCount: pendingRes.count ?? 0,
    failedCount: failedRes.count ?? 0,
    recentJobs: (recentRes.data ?? []) as SheetSyncJobRecord[],
  };
}

export async function invokeGoogleSheetsSync(
  payload: {
    action: 'test_connection' | 'sync_now' | 'process_queue' | 'retry_failed' | 'reconcile';
    eventId: string;
    recordEnvironment?: RecordEnvironment;
    spreadsheetId?: string;
    worksheetName?: string;
    summaryWorksheet?: string;
  },
  accessToken: string
) {
  return invokeEdgeFunction<{
    ok?: boolean;
    processed?: number;
    synced?: number;
    failed?: number;
    spreadsheetTitle?: string;
    spreadsheetId?: string;
  }>('google-sheets-sync', payload, accessToken);
}

export async function invokeAdminSandboxSetMode(
  payload: {
    eventId: string;
    mode: RegistrationMode;
    confirmed: boolean;
    closedStatus?: 'coming_soon' | 'closed';
  },
  accessToken: string
) {
  return invokeEdgeFunction<{
    ok: boolean;
    event: { id: string; registration_mode: RegistrationMode; registration_status: string };
  }>('admin-sandbox', { action: 'set_mode', ...payload }, accessToken);
}

export async function invokeAdminSandboxClearTestData(
  payload: {
    eventId: string;
    confirmText: string;
    clearGoogleTestSheet?: boolean;
  },
  accessToken: string
) {
  return invokeEdgeFunction<{
    ok: boolean;
    summary: {
      deleted_participants: number;
      deleted_passes: number;
      deleted_attendance: number;
      deleted_distributions: number;
      deleted_sync_jobs: number;
    };
    sheetCleared: boolean;
    sheetError: string | null;
  }>('admin-sandbox', { action: 'clear_test_data', ...payload }, accessToken);
}

// Export types cleanly for convenience
export type {
  AnnouncementRecord,
  FaqRecord,
  GalleryItemRecord,
  GuidelineRecord,
  OrganizerRecord,
  RouteStopRecord,
  ScheduleItemRecord,
};
