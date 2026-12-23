/* 流年解说数据；规则格式见 js/desc.js。 */
window.ZiweiDescData = window.ZiweiDescData || {};
window.ZiweiDescData.year = {
  schemaVersion: 1,
  scope: 'year',
  title: '流年',
  sources: [
    { book: '紫微斗数精成上', section: '后天运势——看流年', contentsListedPages: [414], pdfPrintedPages: [427], reviewed: false },
    { book: '紫微斗数流年提要', section: '大小限与流年冲合规则（R01-R18）', contentsListedPages: [85, 86, 91, 133, 143], pdfPrintedPages: [44, 45, 47, 68, 73], reviewed: true }
  ],
  methodology: [
    '三盘合论法：以大限 + 小限 + 流年三者合以冲、刑、合、会，并参看太阳（父/夫）、太阴（母/妻）六亲星。',
    '流年干起流年擎羊「可合不可冲」：逢三合可减凶，逢冲或会天哭七杀于六亲宫防破财。',
    '反吟冲小限（流年支与小限支六冲）防意外损伤；同途伏吟（流年支同小限支）防疾病波动。',
    '竹箩三限：七杀/破军/巨门坐命，若命宫、大限、小限成三合且流年居对冲位，防重病或重大波动。'
  ],
  palaceMeanings: [],
  starMeanings: [],
  rules: [
    {
      id: 'combo-10-diegong-resonance',
      kind: 'overlay',
      scope: 'year',
      when: {
        samePalaceAny: [
          ['流月命宫', '流年命宫'],
          ['流年命宫', '大限命宫'],
          ['流月命宫', '大限命宫'],
          ['流月命宫', '流年官禄'],
          ['流月命宫', '大限财帛']
        ]
      },
      result: {
        title: '【组合10 · 运限叠宫】多层运限同宫叠合引动',
        text: '大限、流年与流月核心宫位落入同一原命宫位，形成「天地人三盘同宫共振」；此宫所主事项（如事业、财务或感情）在该月极易成为焦点，须结合本宫星曜庙旺与各层四化飞入/冲破定吉凶。'
      },
      source: { book: '紫微斗数精成下 / 飞星紫微斗数', section: '三级相扣与天地人三盘叠宫', page: 535 }
    }
  ]
};
