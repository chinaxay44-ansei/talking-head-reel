"""Historical demo storyboard (captions untouched).

This snapshot predates the 2026-12-11 rules. Its short presenter switches and
card/none modes fail the current audit. Rewrite the presenter timeline before
using it for a new reel; see STYLE.md and FRAME-STARTER.md for current workflows.
"""
import json

P = 'premium-finance-demo/project.json'
p = json.load(open(P, encoding='utf-8'))


def L(zh, ar):
    return {'zh-CN': zh, 'ar': ar}


G = 'assets/generated/'
CIRCLE = {'x': 56, 'y': 590, 'w': 290, 'h': 290}

p['scenes'] = [
    {'id': 'hook', 'start': 0, 'end': 1.45, 'kind': 'hook', 'presenter': 'full',
     'title': L('高薪的陷阱', 'فخ الراتب المرتفع'), 'kicker': 'THE HIGH-SALARY TRAP'},
    {'id': 'not-wealth', 'start': 1.45, 'end': 4.7, 'kind': 'stack', 'presenter': 'card',
     'presenterBox': {'x': 40, 'y': 470, 'w': 480, 'h': 820},
     'title': L('工资高，财富却没涨', 'راتب أعلى… وثروة ثابتة'), 'kicker': 'INCOME IS NOT WEALTH',
     'cards': [
         {'title': L('高工资', 'راتب مرتفع'), 'kicker': 'HIGH SALARY', 'image': G + 'cash.jpg', 'at': 0.0, 'dimAt': 0.95},
         {'title': L('财富没积累', 'لا ثروة تُبنى'), 'kicker': 'NO WEALTH BUILT', 'image': G + 'question.jpg', 'at': 0.6,
          'tone': 'alert', 'activeAt': 0.6, 'dimAt': 1.6},
         {'title': L('收入太低？', 'قلة الدخل؟'), 'kicker': 'LOW INCOME?', 'image': G + 'vault.jpg', 'at': 1.55, 'strikeAt': 2.05}]},
    {'id': 'lifestyle-creep', 'start': 4.7, 'end': 10.85, 'kind': 'lineChart', 'presenter': 'circle', 'presenterBox': CIRCLE,
     'title': L('生活方式膨胀', 'تضخّم نمط الحياة'), 'kicker': 'LIFESTYLE CREEP',
     'series': [
         {'label': L('收入', 'الدخل'), 'values': [0.2, 0.24, 0.3, 0.36, 0.44, 0.5, 0.58, 0.66, 0.74, 0.8], 'kind': 'area',
          'color': 'blue', 'at': 0.15, 'drawSeconds': 2.1},
         {'label': L('开销', 'المصاريف'), 'values': [0.16, 0.21, 0.27, 0.34, 0.41, 0.48, 0.55, 0.63, 0.71, 0.77], 'kind': 'line',
          'color': 'salmon', 'at': 0.5, 'drawSeconds': 2.0},
         {'label': L('资产', 'الأصول'), 'values': [0.1, 0.1, 0.11, 0.1, 0.11, 0.11, 0.1, 0.11, 0.11, 0.11], 'kind': 'dashed',
          'color': 'cream', 'at': 4.45, 'drawSeconds': 1.0}],
     'xLabels': [L('起薪', 'البداية'), L('加薪', 'زيادة'), L('再加薪', 'زيادة أخرى'), L('现在', 'الآن')],
     'highlight': {'from': 0.52, 'to': 0.97, 'at': 2.3, 'label': L('生活水平 ↑', 'مستوى المعيشة ↑')}, 'arrow': {'at': 2.45},
     'badge': {'src': G + 'house.jpg', 'label': L('资产没增加', 'الأصول لم تزد'), 'x': 842, 'y': 1030, 'at': 4.55},
     },
    {'id': 'real-wealth', 'start': 10.85, 'end': 18.8, 'kind': 'chain', 'presenter': 'none',
     'title': L('真正的财富', 'الثروة الحقيقية'), 'kicker': 'WHAT REAL WEALTH IS',
     'cards': [
         {'title': L('每月赚多少', 'كم تكسب شهريًا'), 'kicker': 'MONTHLY INCOME', 'image': G + 'cash.jpg', 'at': 0.35, 'dimAt': 3.5},
         {'title': L('能留下多少', 'كم تحتفظ به'), 'kicker': 'WHAT YOU KEEP', 'image': G + 'vault.jpg', 'at': 3.5,
          'activeAt': 3.5, 'dimAt': 5.4},
         {'title': L('拥有多少资产', 'كم تملك من أصول'), 'kicker': 'ASSETS YOU OWN', 'image': G + 'house.jpg', 'at': 5.4,
          'activeAt': 5.4, 'tone': 'gold'},
         {'title': L('背着多少负债', 'كم عليك من ديون'), 'kicker': 'DEBT YOU OWE', 'image': G + 'debt.jpg', 'at': 6.45,
          'activeAt': 6.45, 'tone': 'alert'}]},
    {'id': 'save-invest', 'start': 18.8, 'end': 21.65, 'kind': 'footage', 'presenter': 'none',
     'title': L('储蓄 + 投资', 'ادخار + استثمار'), 'kicker': 'SAVE & INVEST, CONSISTENTLY',
     'clips': [{'src': 'assets/stock/piggy-saving.mp4', 'at': 0, 'trimBeforeSeconds': 0.3},
               {'src': 'assets/stock/investing-charts.mp4', 'at': 1.75, 'trimBeforeSeconds': 1}],
     'cards': [
         {'title': L('收入更低', 'دخل أقل'), 'kicker': 'LOWER INCOME', 'image': G + 'cash.jpg', 'at': 0.25, 'tone': 'muted'},
         {'title': L('坚持储蓄投资', 'يدّخر ويستثمر'), 'kicker': 'SAVES & INVESTS', 'image': G + 'growth.jpg', 'at': 0.9,
          'tone': 'gold', 'activeAt': 1.75}]},
    {'id': 'stronger-base', 'start': 21.65, 'end': 24.85, 'kind': 'lineChart', 'presenter': 'circle', 'presenterBox': CIRCLE,
     'title': L('时间的力量', 'قوة الوقت'), 'kicker': 'A STRONGER BASE OVER TIME',
     'series': [{'label': L('储蓄与投资的积累', 'تراكم الادخار والاستثمار'),
                 'values': [0.06, 0.08, 0.11, 0.15, 0.2, 0.27, 0.36, 0.47, 0.6, 0.76, 0.93], 'kind': 'area', 'color': 'blue',
                 'at': 0.1, 'drawSeconds': 2.2}],
     'xLabels': [L('开始', 'البداية'), L('几年后', 'بعد سنوات'), L('更长时间', 'على المدى الطويل')],
     'highlight': {'from': 0.56, 'to': 0.98, 'at': 1.2, 'label': L('更牢固的财务基础', 'قاعدة مالية أقوى')}, 'arrow': {'at': 1.35},
     },
    {'id': 'real-question', 'start': 24.85, 'end': 30.35, 'kind': 'barChart', 'presenter': 'circle',
     'presenterBox': {'x': 48, 'y': 700, 'w': 290, 'h': 290}, 'chartLeft': 390,
     'title': L('真正的问题', 'السؤال الحقيقي'), 'kicker': 'NOT HOW MUCH YOU EARN',
     'legend': [{'label': L('花掉的', 'ما يُصرف'), 'color': 'graphite'},
                {'label': L('留下并投资的', 'ما يبقى ويُستثمر'), 'color': 'salmon'}],
     'bars': [
         {'label': L('高工资', 'راتب مرتفع'), 'segments': [{'value': 0.86, 'color': 'graphite'}, {'value': 0.1, 'color': 'salmon'}]},
         {'label': L('收入较低', 'دخل أقل'), 'segments': [{'value': 0.38, 'color': 'graphite'}, {'value': 0.34, 'color': 'salmon'}],
          'highlight': True}],
     'barsAt': 0.2,
     'callout': {'bar': 1, 'text': L('留下来\n为你工作', 'يبقى\nويعمل لك'), 'at': 1.75},
     },
    {'id': 'cta', 'start': 30.35, 'end': 35.6, 'kind': 'cta', 'presenter': 'card',
     'presenterBox': {'x': 40, 'y': 420, 'w': 430, 'h': 640},
     'title': L('净资产计算表', 'جدول صافي الثروة'), 'kicker': 'COMMENT TO GET THE SHEET',
     'rows': [
         {'label': L('资产', 'الأصول'), 'kicker': 'ASSETS', 'at': 1.85},
         {'label': L('负债', 'الديون'), 'kicker': 'LIABILITIES', 'at': 2.25},
         {'label': L('净资产', 'صافي الثروة'), 'kicker': 'NET WORTH = ASSETS − LIABILITIES', 'at': 2.65, 'emphasis': True}],
     'keyword': {'label': L('评论区写下', 'اكتب في التعليقات'), 'text': L('财富', 'ثروة'), 'at': 0.15}},
]

W, T = 'assets/sfx/pf-whoosh.wav', 'assets/sfx/pf-tick.wav'
p['sounds'] = ([{'src': W, 'start': s, 'volume': 0.13} for s in (1.45, 4.7, 10.85, 18.8, 21.65, 24.85, 30.35)]
               + [{'src': T, 'start': s, 'volume': 0.16} for s in (2.05, 3.0, 11.2, 14.36, 16.25, 17.3, 19.7, 26.6)]
               + [{'src': 'assets/sfx/pf-hit.wav', 'start': 9.25, 'volume': 0.2},
                  {'src': 'assets/sfx/pf-shimmer.wav', 'start': 30.5, 'volume': 0.1}])
p['cover'] = {'title': L('高薪 ≠ 财富', 'راتب عالٍ ≠ ثروة'), 'accent': L('你能留下多少？', 'كم يبقى لك؟'),
              'kicker': 'SALARY IS NOT WEALTH', 'frameSeconds': 12.0}
p['locales']['ar']['displayScale'] = 0.88
p['locales']['ar']['outputName'] = 'premium-finance-ar-v1'
p['locales']['zh-CN']['outputName'] = 'premium-finance-zh-v1'
json.dump(p, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('ok')
