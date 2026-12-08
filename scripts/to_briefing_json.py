#!/usr/bin/env python3
"""아침 합본 음성 원고(combined_voice_YYYYMMDD.txt)를 data/briefing.json 으로 바꿉니다.

선택으로, 같은 날의 마크다운 브리핑(출처 [n] 목록)을 넘기면
외신·부동산·관심 종목 항목에 겹치는 출처 링크를 붙입니다.

사용:
  python3 scripts/to_briefing_json.py combined_voice_20261208.txt 20261208 \\
      --md briefing_20261208.md --spoken-at 05:15 -o data/briefing.json
"""
import argparse, datetime, json, re, sys
from urllib.parse import urlparse

SECTIONS = [  # 전환 문장 속 이름 -> (id, 대시보드 제목)
    ('외신 정리', 'world', '외신 정리'),
    ('관심 부동산', 'realestate', '관심 부동산 지역'),
    ('관심 종목', 'stocks', '관심 종목'),
    ('투자 흐름 소식', 'invest', '투자 흐름 소식'),
    ('암웨이 관련 소식', 'amway', '암웨이 관련 소식'),
    ('가십거리', 'gossip', '가십거리'),
    ('보험 업계 소식', 'insurance', '보험 업계 소식'),
    ('기업마당', 'bizinfo', '기업마당 지원사업'),
]
ORDER = ['world', 'realestate', 'stocks', 'invest', 'amway', 'gossip', 'insurance', 'bizinfo']
DOW = '월화수목금토일'
# 문단 맨 앞의 전환 문장: "첫째, 외신 정리입니다." / "다음은 가십거리예요."
HEAD = re.compile(r'^\s*(?:첫째|둘째|셋째|다음으로|마지막으로|다음은)?\s*[,，]?\s*([^\n.]{2,40}?)\s*(?:입니다|이에요|예요)\s*\.\s*')
END = re.compile(r'^오늘 브리핑은 여기까지입니다\.?$')
# 링크를 붙일 섹션. 마크다운의 경제 지표는 문장이 겹칠 때만 이 섹션으로 따라옵니다.
LINK_SECTIONS = {'world', 'realestate', 'stocks'}
CITE = re.compile(r'\[(\d+)\]')
MAX_LINKS = 9
# 두 글자여도 기사와 출처를 가르는 말. 경제 지표 불릿을 붙일 때 긴 단어로 쳐요.
STRONG = {'환율', '연준', '코스피'}

# 음성 원고는 숫자·영문을 한글로 읽고, 마크다운은 기호로 적습니다.
REPLACEMENTS = [
    ('에스케이하이닉스', '하이닉스'), ('SK하이닉스', '하이닉스'), ('SK 하이닉스', '하이닉스'),
    ('스페이스엑스', '스페이스엑스'), ('스페이스X', '스페이스엑스'), ('SpaceX', '스페이스엑스'),
    ('에프 십육', '전투기'), ('에프십육', '전투기'), ('F-16', '전투기'), ('F16', '전투기'),
    ('달러당', '달러'), ('원·달러', '달러'), ('원/달러', '달러'),
    ('롯데캐슬골드', '롯데캐슬'), ('한화포레나', '포레나'),
    ('에스앤피오백', '에스피오백'), ('S&P500', '에스피오백'), ('S&P 500', '에스피오백'),
    ('아이젠코트', '아이젠코트'), ('네타냐후', '네타냐후'),
]
STOP = set('''
오늘 어제 이번 관련 소식 공개 확인 그리고 하지만 그런데 아직 지금 기준 자료 내용 이야기
사람들 먼저 다음 위해 대한 통해 따라 가운데 그대로 소폭 크게 각각 지난 전일 이번주
있습니다 했습니다 않습니다 없습니다 많습니다 이에요 예요 입니다 하는 되는 있는 없는
이번의 오늘의 어제의 그리고요 그러나 그래서 이때 그때 매우 아주 약간 계속 이미 바로
'''.split())
HOST_LABEL = {
    'www.timesofisrael.com': '타임스오브이스라엘',
    'www.jta.org': 'JTA',
    'www.democracynow.org': '데모크라시나우',
    'www.cbsnews.com': 'CBS',
    'www.washingtonpost.com': '워싱턴포스트',
    'www.bbc.com': 'BBC',
    'www.aa.com.tr': '아나돌루',
    'live.euronext.com': '유로나이트',
    'www.foxbusiness.com': '폭스비즈니스',
    'finance.yahoo.com': '야후 파이낸스',
    'ir.spacex.com': '스페이스X',
    'apnews.com': 'AP',
    'www.cnbc.com': 'CNBC',
    'tass.com': '타스',
    'ria.ru': '리아노보스티',
    'www.kyivpost.com': '키이우포스트',
    'www.globaltimes.cn': '글로벌타임스',
    'www.lemonde.fr': '르몽드',
    'frontpages.eu': '르몽드 1면',
    'asia.nikkei.com': '닛케이',
    'www.investing.com': '인베스팅',
    'www.brecorder.com': '비즈니스레코더',
    'www.bloomberg.com': '블룸버그',
    'www.ft.com': '파이낸셜타임스',
    'www.yna.co.kr': '연합뉴스',
    'm.stock.naver.com': '네이버증권',
    'www.hankyung.com': '한국경제',
    'www.ajunews.com': '아주경제',
    'kr.investing.com': '인베스팅',
    'www.news1.kr': '뉴스1',
    'www.fntimes.com': '파이낸셜뉴스',
    'aptvs.co.kr': '아파트 실거래',
    'partnexa.com': '분양 일정',
}


def section_of(name):
    for key, sid, title in SECTIONS:
        if key in name:
            return sid, title
    return None


def split_lines(text):
    return [{'title': '', 'text': line.strip(), 'links': []} for line in text.split('\n') if line.strip()]


def parse_voice(path):
    paras = [p.strip() for p in re.split(r'\n\s*\n', open(path, encoding='utf-8').read()) if p.strip()]
    secs, cur = {}, None
    for para in paras:
        matched = HEAD.match(para)
        sec = section_of(matched.group(1)) if matched else None
        if sec:
            cur = sec[0]
            secs.setdefault(cur, {'id': cur, 'title': sec[1], 'items': []})
            rest = para[matched.end():].strip()
            if rest:
                secs[cur]['items'] += split_lines(rest)
            continue
        if cur is None or END.match(para):
            continue  # 인사·날씨·마무리 문장은 섹션에 넣지 않아요
        secs[cur]['items'] += split_lines(para)
    return secs


def normalize(text):
    out = text or ''
    for src, dst in REPLACEMENTS:
        out = out.replace(src, dst)
    return out


def tokens(text):
    found = re.findall(r'[가-힣]{2,}|[A-Za-z][A-Za-z0-9]{2,}', normalize(text))
    out = {word for word in found if word not in STOP}
    if '원화' in (text or '') or '환율' in (text or ''):
        out.add('환율')
    return out


def host_label(url):
    host = urlparse(url).netloc.lower()
    if host in HOST_LABEL:
        return HOST_LABEL[host]
    bare = host[4:] if host.startswith('www.') else host
    return bare or '출처'


def parse_markdown(path):
    """출처 번호와, 대시보드 섹션으로 연결할 불릿을 읽어요."""
    lines = open(path, encoding='utf-8').read().splitlines()
    refs, bullets, current, in_sources = {}, [], None, False
    for line in lines:
        stripped = line.strip()
        if stripped.startswith('## 출처') or stripped == '## 출처':
            in_sources = True
            current = None
            continue
        if in_sources:
            m = re.match(r'\[(\d+)\]\s+(https?://\S+)', stripped)
            if m:
                refs[int(m.group(1))] = m.group(2)
            continue
        if stripped.startswith('#'):
            title = stripped.lstrip('#').strip()
            current = None
            if '외신' in title:
                current = 'world'
            elif '부동산' in title:
                current = 'realestate'
            elif '관심 종목' in title or '한국 경제' in title:
                current = 'stocks'
            elif '경제 지표' in title:
                current = 'indicators'
            continue
        if not current or not stripped or stripped.startswith('#'):
            continue
        nums = [int(n) for n in CITE.findall(stripped)]
        if not nums:
            continue
        body = CITE.sub('', stripped)
        body = re.sub(r'^\s*(?:[-*]|\d+\.)\s*', '', body)
        bullets.append({'section': current, 'tokens': tokens(body), 'nums': nums, 'text': body})
    return refs, bullets


def attach_links(secs, refs, bullets):
    for sid, sec in secs.items():
        if sid not in LINK_SECTIONS:
            continue
        for item in sec['items']:
            item_tokens = tokens(item['text'])
            if not item_tokens:
                continue
            ranked = []
            for bullet in bullets:
                same = bullet['section'] == sid
                # 경제 지표는 별도 제목이라, 외신·종목 문장과 두 단어 이상 겹칠 때만 붙여요.
                cross = bullet['section'] == 'indicators' and sid in ('world', 'stocks')
                if not same and not cross:
                    continue
                shared = item_tokens & bullet['tokens']
                if not shared:
                    continue
                long_hit = any(len(word) >= 4 or word in STRONG for word in shared)
                if same and (len(shared) >= 2 or long_hit):
                    ranked.append((len(shared) + (2 if long_hit else 0), bullet))
                elif cross and len(shared) >= 2 and long_hit:
                    ranked.append((len(shared), bullet))
            ranked.sort(key=lambda pair: -pair[0])
            seen, links = set(), []
            for _score, bullet in ranked:
                for num in bullet['nums']:
                    url = refs.get(num)
                    if not url or url in seen:
                        continue
                    seen.add(url)
                    links.append({'label': host_label(url), 'url': url, '_n': num})
                    if len(links) >= MAX_LINKS:
                        break
                if len(links) >= MAX_LINKS:
                    break
            links.sort(key=lambda link: link['_n'])
            used = {}
            clean = []
            for link in links:
                label = link['label']
                used[label] = used.get(label, 0) + 1
                if used[label] > 1:
                    label = '%s %d' % (link['label'], used[label])
                clean.append({'label': label, 'url': link['url']})
            item['links'] = clean


def build_doc(secs, ymd, spoken_at):
    day = datetime.date(int(ymd[:4]), int(ymd[4:6]), int(ymd[6:]))
    hour, minute = spoken_at.split(':')
    return {
        'date': day.isoformat(),
        'dow': DOW[day.weekday()],
        'title': '아침 합본 브리핑',
        'spokenAt': '%sT%s:%s:00+09:00' % (day.isoformat(), hour.zfill(2), minute.zfill(2)),
        'note': '은조님이 그날 아침 들은 합본 음성 브리핑. 없는 섹션은 그날에 원고가 없었다는 뜻.',
        'order': ORDER,
        'sections': [secs[sid] for sid in ORDER if sid in secs and secs[sid]['items']],
    }


def validate(doc, ymd):
    day = datetime.date(int(ymd[:4]), int(ymd[4:6]), int(ymd[6:]))
    errors = []
    if doc.get('date') != day.isoformat():
        errors.append('date')
    if doc.get('dow') != DOW[day.weekday()]:
        errors.append('dow')
    for key in ('title', 'spokenAt', 'note', 'order', 'sections'):
        if key not in doc:
            errors.append('missing ' + key)
    if doc.get('order') != ORDER:
        errors.append('order')
    seen = []
    for sec in doc.get('sections') or []:
        if not sec.get('id') or not str(sec.get('title') or '').strip():
            errors.append('section')
        seen.append(sec.get('id'))
        if not sec.get('items'):
            errors.append('empty ' + str(sec.get('id')))
        for item in sec.get('items') or []:
            if not isinstance(item.get('title'), str) or not isinstance(item.get('text'), str):
                errors.append('item')
            if not str(item.get('text') or '').strip() and not str(item.get('title') or '').strip():
                errors.append('blank item')
            for link in item.get('links') or []:
                if not link.get('label') or not str(link.get('url') or '').startswith('http'):
                    errors.append('link')
    if seen != [sid for sid in ORDER if sid in seen]:
        errors.append('section order')
    if len(seen) < 1:
        errors.append('no sections')
    return errors


def main():
    parser = argparse.ArgumentParser(description='합본 음성 원고를 data/briefing.json 으로 바꿉니다.')
    parser.add_argument('voice', help='combined_voice_YYYYMMDD.txt')
    parser.add_argument('ymd', help='YYYYMMDD')
    parser.add_argument('--md', help='출처 번호가 있는 마크다운. 외신·부동산·종목에 링크를 붙입니다.')
    parser.add_argument('--spoken-at', default='05:15', help='음성 시각 HH:MM (한국 시간). 기본 05:15')
    parser.add_argument('-o', '--output', help='쓸 파일. 없으면 표준 출력')
    args = parser.parse_args()
    if not re.fullmatch(r'\d{8}', args.ymd):
        parser.error('날짜는 YYYYMMDD')
    if not re.fullmatch(r'\d{1,2}:\d{2}', args.spoken_at):
        parser.error('시각은 HH:MM')
    secs = parse_voice(args.voice)
    if args.md:
        refs, bullets = parse_markdown(args.md)
        attach_links(secs, refs, bullets)
    doc = build_doc(secs, args.ymd, args.spoken_at)
    errors = validate(doc, args.ymd)
    if errors:
        sys.stderr.write('briefing.json 모양이 이상해요: %s\n' % ', '.join(errors))
        return 1
    payload = json.dumps(doc, ensure_ascii=False, indent=2) + '\n'
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as fh:
            fh.write(payload)
    else:
        sys.stdout.write(payload)
    counts = []
    for sec in doc['sections']:
        nlinks = sum(len(item['links']) for item in sec['items'])
        counts.append('%s %d항목 링크%d' % (sec['id'], len(sec['items']), nlinks))
    sys.stderr.write('OK %s (%s) %s\n' % (doc['date'], doc['dow'], ' · '.join(counts)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
