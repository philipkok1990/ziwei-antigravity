/* 大限解说数据；规则格式见 js/desc.js。 */
window.ZiweiDescData = window.ZiweiDescData || {};
window.ZiweiDescData.ten = {
  schemaVersion: 1,
  scope: 'decade',
  title: '大限',
  sources: [
    { book: '紫微斗数精成上', section: '后天运势——岁限的分析推断；大限天干与大限分析', contentsListedPages: [408, 411, 413], pdfPrintedPages: [421, 424, 426], reviewed: false },
    { book: '紫微斗数流年提要', section: '批流年总纲与大限法则', contentsListedPages: [75, 79, 80, 88], pdfPrintedPages: [39, 41, 42, 46], reviewed: true }
  ],
  methodology: [
    '大限主十年祸福，北斗星曜主前五年，南斗星曜主后五年。',
    '大限本宫无吉而三合对宫有吉，主增吉；本宫有吉而三合对宫有凶，主减吉。',
    '大限入天伤宫时，小限忌再过天伤、天使二宫。',
    '命重于限 vs 限重于命：原局甚佳者逢凶限多损外物；原局平平而某限吉星聚集者，该限可享泰十年。'
  ],
  palaceMeanings: [],
  starMeanings: [],
  rules: [
    {
      id: 'liunian-tiyao-decade-money-overlay',
      kind: 'overlay',
      scope: 'decade',
      when: {
        stackIncludes: ['大限命宫', '大限财帛']
      },
      result: {
        title: '大限财帛与大限命宫参看',
        text: '大限主十年整体资源与事业基调；若大限本宫逢四杀空劫凑齐，主十年多阻、宜守成避险。'
      },
      source: { book: '紫微斗数流年提要', section: '大限三方加减与空劫会限', page: 88 }
    }
  ]
};
