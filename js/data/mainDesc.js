/*
 * 本命资料：十二宫基本意义、十四主星特质与经典组合规则。
 */
window.ZiweiDescData = window.ZiweiDescData || {};
window.ZiweiDescData.main = {
  schemaVersion: 1,
  scope: 'natal',
  title: '本命',
  sources: [
    { book: '紫微斗数精成上', section: '斗数十二宫的基本意义', contentsListedPages: [42, 43], pdfPrintedPages: [55, 56] },
    { book: '紫微斗数精成上', section: '斗数分析推演概论', contentsListedPages: [47], pdfPrintedPages: [60] }
  ],
  analysisMethod: [
    '先依问题确定主宫位。',
    '查看本宫主星及庙、旺、得、利、平、陷等状态。',
    '再看同宫辅曜、煞曜及其他星曜如何支持或牵制。',
    '结合三方四正与左右邻宫，不以单星作完整判断。'
  ],
  palaceMeanings: [
    { palace: '命宫', aliases: ['命'], title: '命宫', text: '观察个人的性情、思路、能力与整体人生倾向；本命分析以此宫为主要参照，并结合三方四正。' },
    { palace: '兄弟宫', aliases: ['兄弟'], title: '兄弟宫', text: '观察手足及同辈关系、互动与可能的支持，也可按论题延伸看母亲或合作关系。' },
    { palace: '夫妻宫', aliases: ['夫妻'], title: '夫妻宫', text: '观察伴侣特质、相处方式、感情关系与婚姻议题，也可参考本人对伴侣关系的态度。' },
    { palace: '子女宫', aliases: ['子女'], title: '子女宫', text: '观察子女关系与互动，也可延伸参考创造、学习、晚辈及相关生活议题。' },
    { palace: '财帛宫', aliases: ['财帛'], title: '财帛宫', text: '观察收入来源、理财与资源运用倾向；财务结论仍需结合相关宫位和全盘。' },
    { palace: '疾厄宫', aliases: ['疾厄'], title: '疾厄宫', text: '传统盘理用来观察身体状态与健康议题的象征位置；不能据此诊断疾病或替代医疗意见。' },
    { palace: '迁移宫', aliases: ['迁移'], title: '迁移宫', text: '观察外在环境、社会活动、外出变化及适应环境的倾向，并与命宫一并参看。' },
    { palace: '交友宫', aliases: ['交友', '仆役宫', '奴仆宫'], title: '交友宫', text: '观察朋友、同事、团队与合作关系，以及人际往来中的助力和摩擦。' },
    { palace: '官禄宫', aliases: ['官禄', '事业宫', '事业'], title: '官禄宫', text: '观察工作方向、职位角色、事业发展与做事方式；具体判断需与命宫及相关宫位合看。' },
    { palace: '田宅宫', aliases: ['田宅'], title: '田宅宫', text: '观察家庭居住环境、家宅资源与不动产相关议题。' },
    { palace: '福德宫', aliases: ['福德'], title: '福德宫', text: '观察内在状态、兴趣、精神生活与个人的享受方式。' },
    { palace: '父母宫', aliases: ['父母'], title: '父母宫', text: '观察父母关系、成长支持与家庭背景，也可按论题参考师长或上级关系。' }
  ],
  starMeanings: [
    { star: '紫微', title: '紫微（北斗帝星 · 阴土）', text: '主尊贵、统筹与领导气度。喜左辅、右弼同会以成百官朝拱；若无辅曜相伴则易显孤高自重。' },
    { star: '天机', title: '天机（南斗益算 · 阴木）', text: '主智慧、谋略、变通与敏锐思考。善于策划分析、举一反三，但若逢煞忌易多思多虑、心绪不定。' },
    { star: '太阳', title: '太阳（中天贵星 · 阳火）', text: '主光明、博爱、声望与奉献。庙旺主精力充沛、乐于助人且有格局；落陷则劳心费力、宜防过度付出。' },
    { star: '武曲', title: '武曲（北斗财星 · 阴金）', text: '主刚毅、果断、执行力与实质财富。重效率与原则，利实业、金融与技术；惟性情偏刚直，入六亲宫宜多柔和。' },
    { star: '天同', title: '天同（南斗福星 · 阳水）', text: '主温和、福气、协调与人缘。性格随和重生活品质，善于化解冲突；惟安逸时易缺冲劲，适度历练反能成器。' },
    { star: '廉贞', title: '廉贞（北斗次桃花 · 阴火）', text: '主原则、威仪、人际魅力与复杂情志。亦正亦邪、极重规矩与尊严，在官禄主权责，逢桃花或煞星则情感起伏大。' },
    { star: '天府', title: '天府（南斗令星 · 阳土）', text: '主库藏、稳重、包容与守成。善于统筹资源、维护既有基业，处事谨慎而有大局观，最喜禄存与辅弼。' },
    { star: '太阴', title: '太阴（中天富星 · 阴水）', text: '主细腻、内敛、积蓄与母性关怀。庙旺主财禄丰盈、审美敏锐、重家庭；落陷则易敏感多疑或思虑偏深。' },
    { star: '贪狼', title: '贪狼（北斗正桃花 · 阳木水）', text: '主欲望、才艺、交际与拓展。多才多艺、适应力强且长于人脉经营，遇火铃可成爆发之格，亦需防分散精力。' },
    { star: '巨门', title: '巨门（北斗暗星 · 阴水）', text: '主口才、研究、剖析与是非辨析。长于深度思考、语言表达与专业钻研；逢化忌或煞星则易生口舌或疑虑。' },
    { star: '天相', title: '天相（南斗印星 · 阳水）', text: '主辅佐、公允、体面与协调。注重形象与规则，善于扮演桥梁与幕僚角色，易受邻宫（紫微、巨门等）夹辅影响。' },
    { star: '天梁', title: '天梁（南斗荫星 · 阳土）', text: '主荫庇、清高、医疗、教育与逢凶化吉。有长者风范与原则性，能解厄扶危，惟多历经考验后方显沉稳。' },
    { star: '七杀', title: '七杀（南斗将星 · 阴火金）', text: '主刚烈、肃杀、独立与开疆拓土。魄力足、敢担当、不喜受拘束，人生多重大转折，宜走专业或开创之路。' },
    { star: '破军', title: '破军（北斗耗星 · 阴水）', text: '主破旧立新、变革与先锋。不甘平庸、勇于推翻重来，极具创意与突破力，成败起伏往往较为鲜明。' }
  ],
  rules: [
    {
      id: 'combo-01-taiyang-miao',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫', '官禄'], branches: ['寅', '卯', '辰', '巳', '午'] },
        stars: { all: [{ name: '太阳', brightness: ['庙', '旺'] }] }
      },
      result: {
        title: '【组合01 · 单星庙旺】太阳庙旺守命/官（日照雷门 / 日丽中天）',
        text: '太阳居寅卯辰巳午庙旺之地坐命或官禄，主光明磊落、精力充沛、乐于助人且具领导声望，白天生人格局更显。'
      },
      source: { book: '紫微斗数入门与精要合璧 / 紫微斗数大全', section: '太阳入命与贵局', page: 58 }
    },
    {
      id: 'combo-02-major-xian-ji',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫'] },
        stars: { any: [{ type: 'major', brightness: ['陷', '不'], mutagen: ['忌'] }] }
      },
      result: {
        title: '【组合02 · 单星落陷化忌】命宫主星落陷逢生年化忌',
        text: '主星失陷又逢生年化忌守命，主自我要求高、早年多历波折磨砺，宜借专业深耕、稳扎稳打转化执着为专注力。'
      },
      source: { book: '紫微斗数入门与精要合璧', section: '第六章 谈四化（化忌）', page: 103 }
    },
    {
      id: 'combo-03-zifu-tonggong',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { branches: ['寅', '申'] },
        stars: { all: ['紫微', '天府'] }
      },
      result: {
        title: '【组合03 · 双星同宫】紫府同宫格（寅/申宫）',
        text: '紫微与天府同坐寅宫或申宫，主格局稳重宏大、重信守诺、统筹管理能力强，若会左辅右弼或禄存更显贵气。'
      },
      source: { book: '紫微斗数大全', section: '第五章 格局论', page: 232 }
    },
    {
      id: 'combo-04-jiyuetongliang',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫', '官禄'] },
        scopeStars: { all: ['天机', '太阴', '天同', '天梁'] }
      },
      result: {
        title: '【组合04 · 多星三方四正】机月同梁格',
        text: '本宫与三方四正会齐天机、太阴、天同、天梁四星，主处事条理分明、稳健细致，利企划、研发、公教、法务或大机构管理。'
      },
      source: { book: '紫微斗数精成下', section: '第十一章 命例推演', page: 451 }
    },
    {
      id: 'combo-05-huotan-lingtan',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { branches: ['辰', '戌', '丑', '未'] },
        stars: { all: ['贪狼'], any: ['火星', '铃星'] }
      },
      result: {
        title: '【组合05 · 主煞庙旺组合】火贪 / 铃贪格（四墓地）',
        text: '贪狼于辰戌丑未四墓库地与火星或铃星同宫，主行动力与开创爆发力极强，常有跨界突破或横发契机（忌逢空劫羊陀破局）。'
      },
      source: { book: '紫微斗数入门与精要合璧', section: '第八章 谈火铃', page: 112 }
    },
    {
      id: 'combo-06-guiren-jiaming',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫'] },
        clamp: { anyPair: [['左辅', '右弼'], ['天魁', '天钺'], ['文昌', '文曲']] }
      },
      result: {
        title: '【组合06 · 邻宫夹辅】左右 / 魁钺 / 昌曲夹命格',
        text: '左右邻宫分见成对吉曜夹辅命宫（夹宫力量仅次于同宫），主贵人助力强、才华易得提携，一生逢难常有转圜。'
      },
      source: { book: '紫微斗数大全 / 紫微斗数精成上', section: '六夹命吉与夹拱优先级', page: 236 }
    },
    {
      id: 'combo-07-caibo-zihua',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['财帛'] },
        fourHua: { any: [{ flow: 'self', hua: '禄' }, { flow: 'self', hua: '忌' }] }
      },
      result: {
        title: '【组合07 · 四化自化】财帛宫自化禄 / 自化忌',
        text: '财帛宫自化禄主「露白」（来财显眼易被分润或花销大）；自化忌主「消散」（资金不易留存、宜做现金流管控或定期储蓄）。'
      },
      source: { book: '飞星紫微斗数专论四化', section: '自化禄出与自化忌出', page: 86 }
    },
    {
      id: 'combo-08-feilu-zihuaji',
      kind: 'combination',
      scope: 'natal',
      when: {
        fourHua: { all: [{ flow: 'out', hua: '禄', destSelfHua: ['忌'], sameStarDestSelf: true }] }
      },
      result: {
        title: '【组合08 · 四化飞出逢自化】飞禄入他宫逢同星自化忌（禄随忌走）',
        text: '本宫宫干飞化禄入他宫，恰逢对宫同星曜自化忌，构成「禄随忌走成双忌」，对本宫易成加倍损耗或事与愿违，合作投资须谨慎。'
      },
      source: { book: '飞星紫微斗数', section: '第一章第八节 入宫逢自化', page: 54 }
    },
    {
      id: 'combo-09-danji-ruku',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫', '财帛', '官禄'] },
        fourHua: { all: [{ flow: 'out', hua: '忌', destPalaces: ['田宅', '兄弟', '疾厄'] }] }
      },
      result: {
        title: '【组合09 · 四化飞入收藏】命财官化忌飞入田宅三方（单忌入库）',
        text: '命财官三方宫干化忌飞入田宅、兄弟或疾厄等收藏库位，单忌主收敛入库、勤俭务实、善于守成置产（须防多忌冲破）。'
      },
      source: { book: '飞星紫微斗数专论四化', section: '单忌收藏铁律与三方互忌', page: 83 }
    },
    {
      id: 'zhuohong-riyue-tongguang',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫'], branches: ['丑', '未'] },
        trineStars: { all: ['太阳', '太阴'] }
      },
      result: {
        title: '日月照壁 / 日月同光格',
        text: '命宫居丑或未，对宫见太阳、太阴同宫照命，主光明磊落、富贵可期，宜结合庙旺与吉化参看。'
      },
      source: { book: '紫微斗数入门与精要合璧', section: '第三章 对宫与三合', page: 80 }
    },
    {
      id: 'zhuohong-matou-daijian',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫'], branches: ['午'] },
        stars: { all: ['擎羊'], any: ['贪狼', '天同'] }
      },
      result: {
        title: '马头带箭格',
        text: '擎羊与贪狼或天同同在午宫守命，主威镇边疆、魄力非凡，多历磨砺后可成大事（辰戌人佳，丑未次之）。'
      },
      source: { book: '紫微斗数入门与精要合璧', section: '第七章 谈羊陀', page: 106 }
    },
    {
      id: 'zhuohong-kongjie-life',
      kind: 'combination',
      scope: 'natal',
      when: {
        palace: { names: ['命宫'] },
        stars: { any: ['地空', '地劫'] }
      },
      result: {
        title: '命逢地空 / 地劫',
        text: '命宫见地空或地劫，主思维超脱、不拘传统，极具创意或哲学宗教慧根；惟世俗求财易有起伏，宜走专业技艺或研发之路。'
      },
      source: { book: '紫微斗数入门与精要合璧', section: '第九章 谈空劫', page: 118 }
    }
  ]
};
