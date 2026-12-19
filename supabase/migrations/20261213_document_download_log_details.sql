-- เพิ่มรายละเอียดชื่อเอกสารและรูปแบบไฟล์ลงในบันทึกสถิติการดาวน์โหลด
-- เอกสารหน้าเว็บส่วนหนึ่งเป็นรายการคงที่ในโค้ด (ไม่อยู่ในตาราง documents)
-- จึงต้องรับชื่อและรูปแบบจากฝั่งผู้เรียกเพื่อให้สถิติอ่านได้จริง

create or replace function public.register_document_download(
  _document_id text,
  _download_type text default 'file',
  _document_title text default null,
  _document_format text default null
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_title text := coalesce(nullif(trim(_document_title), ''), '');
  v_format text := coalesce(nullif(trim(_document_format), ''), '');
begin
  if _document_id is null or length(trim(_document_id)) = 0 then
    return;
  end if;

  if v_title = '' or v_format = '' then
    select coalesce(nullif(v_title, ''), title_th), coalesce(nullif(v_format, ''), format)
      into v_title, v_format
    from public.documents
    where id = _document_id;
  end if;

  update public.documents
  set download_count = download_count + 1,
      updated_at = now()
  where id = _document_id;

  insert into public.document_downloads (
    document_id, document_title, format, download_type, user_id
  ) values (
    _document_id, coalesce(v_title, ''), coalesce(v_format, ''),
    coalesce(nullif(_download_type, ''), 'file'), auth.uid()
  );
end;
$function$;
