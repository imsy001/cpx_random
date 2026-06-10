# Daily Random Picker

노션에 임베딩하기 좋은 작은 정적 웹앱입니다.

## 포함 기능

- 날짜 기준 고정 랜덤 선택
- 항목별 10회 진행 현황
- 이전 기록 토글
- GitHub Pages 배포 가능
- `localStorage` 또는 Supabase 외부 저장 지원

## GitHub Pages 배포

1. 이 폴더를 GitHub 저장소로 올립니다.
2. GitHub 저장소의 `Settings > Pages`로 이동합니다.
3. `Deploy from a branch`를 선택합니다.
4. 브랜치를 `main`, 폴더를 `/ (root)`로 선택합니다.
5. 잠시 후 발급된 `https://...github.io/...` 주소를 노션 `/embed`에 넣습니다.

## 두 명이 따로 쓰는 방법

URL 뒤에 `?user=` 값을 붙이면 기록이 분리됩니다.

- 사용자 A: `https://USERNAME.github.io/REPO/?user=a`
- 사용자 B: `https://USERNAME.github.io/REPO/?user=b`

노션 임베드도 각자 다른 URL을 넣으면 됩니다.
같은 Supabase를 써도 `user` 값이 다르면 기록이 섞이지 않습니다.

## 외부 저장 켜기

기본은 브라우저 저장입니다. 브라우저나 기기가 바뀌어도 기록을 유지하려면 Supabase를 연결하세요.

### 1. Supabase 테이블 생성

SQL Editor에서 아래 SQL을 실행합니다.

```sql
create table if not exists public.draw_history (
  id uuid primary key default gen_random_uuid(),
  app_id text not null,
  draw_date text not null,
  count integer not null,
  picks jsonb not null,
  updated_at timestamptz not null default now(),
  unique (app_id, draw_date)
);

alter table public.draw_history enable row level security;

create policy "public read draw_history"
on public.draw_history
for select
to anon
using (true);

create policy "public insert draw_history"
on public.draw_history
for insert
to anon
with check (true);

create policy "public update draw_history"
on public.draw_history
for update
to anon
using (true)
with check (true);

create policy "public delete draw_history"
on public.draw_history
for delete
to anon
using (true);
```

### 2. `config.js` 수정

`config.js`에서 아래처럼 바꿉니다.

```js
window.APP_CONFIG = {
  storage: {
    mode: "supabase",
    appId: "daily-random-picker",
    supabaseUrl: "https://YOUR_PROJECT.supabase.co",
    supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",
    tableName: "draw_history",
  },
};
```

### 3. 다시 배포

수정한 `config.js`까지 GitHub에 올리면, 같은 URL을 여는 모든 환경에서 기록을 공유할 수 있습니다.

### 주의

이 방식은 정적 웹앱에서 공개 `anon key`를 사용하는 구조라서, URL을 아는 사용자는 같은 기록을 읽고 쓸 수 있습니다.
혼자만 쓰는 용도나 작은 팀 공유에는 간단하지만, 엄격한 권한 제어가 필요하면 별도 백엔드나 인증을 붙이는 편이 안전합니다.

## 저장 방식

- `mode: "local"`: 현재 브라우저에만 저장
- `mode: "supabase"`: 외부 DB에 저장
