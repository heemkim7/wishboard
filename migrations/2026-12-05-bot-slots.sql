-- 2026-12-05 봇 칸 정리 (주인 요청 "봇 계정 만료 칸 정리해줘", 2026-12-04 2인 실전 테스트 리포트의 "봇·만료 14칸").
--
-- 하는 일: 봇 지갑(닉네임 '네온봇'+숫자, guest:)이 들고 있는, 기간이 끝난 전광판 칸 13개를 빈 칸으로 되돌린다.
--   STREET_1..10, PLOT_2, PLOT_4, PLOT_7 (2026-11-13에 tools/plaza-bots.mjs가 걸고 그날 끝남).
--   빈 칸 모양은 schema.sql의 처음 줄과 같다: 주인 없음, 'K-TIMES SQUARE', 'N번 메인거리 / 거리 쪽 큰 화면 / 가격' 문구, 🔥, 흰 글씨.
--   현재가(current_bid)는 그대로 둔다(자리마다 정해진 값).
-- 하지 않는 일: 지갑, 코인 기록, 전광판 기록, 분양은 건드리지 않는다(봇은 땅이 없고 순위표에서는 이미 숨겨져 있다).
--   봇이 아닌 칸(힘킴, 하하호호, 네온후드55, 맨해튼호떡74, 점검1)과 지금 켜진 칸은 건드리지 않는다.
-- 안전장치: 아래 13칸 중 봇 지갑이 들고 있고 기간이 끝난 칸만 바꾼다. 봇이 든 칸 중 켜진 것이 있으면 아무것도 바꾸지 않고 멈춘다.
-- 다시 돌려도 된다(두 번째는 0칸).
-- Worker의 /rt/world 캐시는 15초 안에 새 줄을 읽는다. 방 서버(DO)가 들고 있던 옛 줄은 기간이 끝난 칸이라 응원·화면에 쓰이지 않는다.

BEGIN;

DO $guard$
DECLARE lit_bots INT;
BEGIN
  SELECT count(*) INTO lit_bots
  FROM public.billboards b JOIN public.wallets w ON w.actor_id = b.holder_id
  WHERE w.nickname ~ '^네온봇[0-9]+$' AND b.holder_id LIKE 'guest:%'
    AND COALESCE(b.lit_until, b.expires_at) > now();
  IF lit_bots > 0 THEN
    RAISE EXCEPTION '중단: 봇 지갑이 든 칸 중 지금 켜진 칸이 % 개 있습니다. 아무것도 바뀌지 않았습니다.', lit_bots;
  END IF;
END $guard$;

WITH target AS (
  SELECT b.slot_id
  FROM public.billboards b JOIN public.wallets w ON w.actor_id = b.holder_id
  WHERE b.slot_id IN ('STREET_1','STREET_2','STREET_3','STREET_4','STREET_5','STREET_6','STREET_7','STREET_8','STREET_9','STREET_10',
                      'PLOT_2','PLOT_4','PLOT_7')
    AND w.nickname ~ '^네온봇[0-9]+$' AND b.holder_id LIKE 'guest:%'
    AND COALESCE(b.lit_until, b.expires_at) <= now()
), done AS (
  UPDATE public.billboards b
  SET holder_id = NULL,
      holder_name = 'K-TIMES SQUARE',
      line1 = CASE WHEN b.slot_id LIKE 'STREET_%' THEN substr(b.slot_id, 8) || '번 메인거리' ELSE substr(b.slot_id, 6) || '번 거리 전광판' END,
      line2 = CASE WHEN b.slot_id LIKE 'STREET_%' THEN '거리 쪽 큰 화면' ELSE '건물 앞 큰 화면' END,
      line3 = CASE WHEN b.slot_id LIKE 'STREET_%' THEN '200~400 코인' ELSE '100~300 코인' END,
      emoji = '🔥', bg_theme = 'cyber_navy', text_color = '#ffffff',
      external_url = NULL, photo_id = NULL, photo_status = NULL, frame = NULL,
      cheers = 0, lit_on = NULL, lit_days = 0,
      protected_until = now(), expires_at = now(), lit_until = now(), updated_at = now()
  FROM target t
  WHERE b.slot_id = t.slot_id
  RETURNING b.slot_id
)
SELECT count(*) AS slots_cleared, string_agg(slot_id, ' ' ORDER BY slot_id) AS slots FROM done;

COMMIT;

-- 확인 (읽기 전용): 봇 지갑이 든 칸 수. 0이어야 한다.
SELECT (SELECT count(*) FROM public.billboards b JOIN public.wallets w ON w.actor_id = b.holder_id
        WHERE w.nickname ~ '^네온봇[0-9]+$') AS bot_slots_left,
       (SELECT count(*) FROM public.billboards WHERE slot_id ~ '^(STREET_([1-9]|10)|PLOT_[247])$' AND holder_id IS NULL) AS cleared_now_empty;
