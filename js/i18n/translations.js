/* ===================================
   Translation dictionaries
   English is the default/original text already written into the HTML,
   so it isn't listed here — i18n.js falls back to the original DOM
   text whenever the active language is "en" or a key is missing.
=================================== */

window.I18N = {
    zh: {
                        "assessment.keywordPrompt": "关键词安全提示（不是医疗风险评估）",
        "assessment.privacyNotePrefix": "提交前请阅读",
        "assessment.privacyPolicyLink": "隐私政策",
        "assessment.privacyNoteSuffix": "，了解您的信息如何被处理和保留。",
        "assessment.consentStatement": "我明确同意 Health Management 收集并使用我填写的健康信息，以提供本次个性化健康教育信息整理服务，并将信息披露给获授权的运营人员。我已阅读隐私政策。",
        "account.note": "您的账户用于登录和订单相关功能。健康信息会在每次一次性请求中单独提交，不会作为健康档案保存在网站账户中。",
                "brand.name": "Health Management",
        "nav.home": "首页",
        "a11y.skipToMain": "跳至主要内容",
        "a11y.changeLanguage": "切换语言",
        "nav.assessment": "健康评估",
        "nav.marketplace": "商城",
        "nav.education": "教育",
        "nav.fitnessOverview": "健身总览",
        "nav.fitness": "健身",
        "nav.strength": "力量",
        "nav.control": "动作控制",
        "nav.power": "爆发力",
        "nav.contact": "联系我们",
        "nav.login": "登录",
        "nav.account": "账户",
        "nav.myAssessments": "我的评估",
        "nav.myOrders": "我的订单",
        "nav.admin": "管理后台",
        "nav.myAccount": "我的账户",
        "account.dashboard.eyebrow": "账户总览",
        "account.dashboard.title": "我的账户",
        "account.dashboard.intro": "在一个页面查看会员计划、教育订阅和近期订单。",
        "account.dashboard.refresh": "刷新",
        "account.dashboard.loading": "正在加载账户信息…",
        "account.dashboard.profileKicker": "个人资料",
        "account.dashboard.profile": "个人资料",
        "account.dashboard.name": "姓名",
        "account.dashboard.email": "电子邮箱",
        "account.dashboard.plan": "账户计划",
        "account.dashboard.learningKicker": "学习权限",
        "account.dashboard.education": "教育订阅",
        "account.dashboard.manageEducation": "管理教育订阅",
        "account.dashboard.ordersKicker": "购买记录",
        "account.dashboard.orders": "我的订单",
        "account.dashboard.ordersIntro": "查看付款和配送进度。",
        "account.dashboard.shop": "访问商城",
        "account.dashboard.loadingOrders": "正在加载订单…",
        "account.dashboard.loaded": "账户信息已更新。",
        "account.dashboard.partialError": "部分信息暂时无法加载，请刷新重试。",
        "account.dashboard.sessionExpired": "登录已过期，请重新登录。",
        "account.dashboard.planFree": "免费",
        "account.dashboard.planMember": "会员",
        "account.dashboard.planVip": "VIP",
        "account.dashboard.educationActive": "订阅有效",
        "account.dashboard.educationCancel": "订阅将在当前计费周期结束时到期",
        "account.dashboard.educationReview": "付款需要人工审核",
        "account.dashboard.educationPastDue": "付款需要处理",
        "account.dashboard.educationInactive": "没有有效的教育订阅",
        "account.dashboard.periodEnd": "当前周期结束日期",
        "account.dashboard.ordersEmpty": "您目前还没有订单。",
        "account.dashboard.ordersUnavailable": "暂时无法获取订单记录。",
        "account.dashboard.order": "订单",
        "account.dashboard.items": "商品",
        "account.dashboard.payment": "付款",
        "account.dashboard.delivery": "配送",
        "account.dashboard.tracking": "追踪配送",
        "account.dashboard.itemFallback": "商品",
        "account.dashboard.orderDate": "下单日期",
        "account.dashboard.statusPaid": "已付款",
        "account.dashboard.statusPending": "处理中",
        "account.dashboard.statusCanceled": "已取消",
        "account.dashboard.statusFailed": "付款失败",
        "account.dashboard.statusRefunded": "已退款",
        "account.dashboard.statusPreparing": "准备中",
        "account.dashboard.statusShipped": "已发货",
        "account.dashboard.statusDelivered": "已送达",































































































        "fitness.contactCta": "联系我们了解更多",
        "legal.disclaimer.title": "免责声明",
        "legal.disclaimer.p1": "本平台仅提供一般性的健康与保健信息。",
        "legal.disclaimer.p2": "我们不提供医疗建议、诊断或治疗。",
        "legal.disclaimer.p3": "所提供的信息不能替代专业的医疗建议、诊断或治疗。",
        "legal.disclaimer.p4": "如有任何医疗问题，请务必咨询具备资质的医疗服务提供者。",
        "legal.disclaimer.p5": "如有健康疑虑，请咨询合格的医疗专业人员。在澳大利亚遇到紧急情况，请拨打 000。不要为了使用本网站而延误紧急医疗救助。",
        "legal.privacy.title": "隐私政策",
        "legal.privacy.updated": "最后更新：2026年",
        "legal.privacy.intro": "本隐私政策说明了我们在您使用本平台时如何收集、使用和保护您的信息。",
        "legal.privacy.collectTitle": "我们收集的信息",
        "legal.privacy.collectBody": "我们会收集运营服务所需的账户、联系、订单和支付状态信息。健康问卷答案会通过内存中继发送到运营者已连接的管理页面，供其下载到本地电脑并审核。用户提交时运营者必须在线。网站数据库不会保存这些答案作为病史记录。如果本地接收端离线或未确认接收，提交会失败，不会进入网站队列。运营者浏览器会在下载前使用 AES-256-GCM 加密文件，运营者必须自行妥善保管密码及任何解密后的副本。",
        "legal.privacy.useTitle": "我们如何使用您的信息",
        "legal.privacy.useIntro": "我们使用您的信息用于：",
        "legal.privacy.useLi1": "根据本次提交的信息生成一次性一般健康与保健反馈",
        "legal.privacy.useLi2": "安全地处理付款",
        "legal.privacy.useLi3": "运营、保护和维护平台",
        "legal.privacy.paymentTitle": "支付处理",
        "legal.privacy.paymentBody": "所有付款均通过 Stripe 安全处理。我们不会存储您的支付信息。",
        "legal.privacy.providersTitle": "服务提供商与数据位置",
        "legal.privacy.providersBody": "网站使用 GitHub Pages 提供公开网页文件，使用 Render 托管 API，使用 Supabase 管理账户与商业数据，使用 Stripe 处理付款，并使用 Web3Forms 传递联系表单消息。根据服务地点和配置，这些服务商可能在澳大利亚境外处理技术或账户信息。健康问卷答案不会作为病史记录写入网站的账户或商业数据库。各服务商自己的隐私条款也适用于其处理的信息。",
        "legal.privacy.retentionTitle": "数据保留",
        "legal.privacy.retentionBody": "账户、订单、付款状态和交易记录可能会在运营服务以及履行会计、税务、安全、争议处理和法律义务所合理需要的期限内保留。健康问卷内容由后端中继临时处理；确认接收后，运营者可以将其下载为加密本地文件。运营者负责本地文件及解密副本的保留和删除。技术日志可能包含有限的元数据，并受服务提供商的保留设置约束。",
        "legal.privacy.sharingTitle": "数据共享",
        "legal.privacy.sharingBody": "我们不会出售或出租您的个人数据。我们可能会与运营本平台所需的可信第三方服务共享有限的数据。",
        "legal.privacy.securityTitle": "数据安全",
        "legal.privacy.securityBody": "我们会采取合理措施保护您的信息，但无法保证绝对的安全性。",
        "legal.privacy.rightsTitle": "您的权利",
        "legal.privacy.rightsBody": "您可以通过联系我们来申请访问、更正或删除您的个人数据。",
        "legal.privacy.contactTitle": "联系方式",
        "legal.privacy.contactBody": "如有任何问题，请通过以下方式联系我们：",
        "legal.terms.title": "服务条款",
        "legal.terms.updated": "最后更新：2026年",
        "legal.terms.intro": "访问或使用本平台即表示您同意以下条款：",
        "legal.terms.useTitle": "服务使用",
        "legal.terms.useBody": "您同意仅将本平台用于合法目的，并提供准确的信息。",
        "legal.terms.paymentsTitle": "付款",
        "legal.terms.paymentsBody": "所有付款均通过 Stripe 处理。价格会在结账前显示。本条款不排除、限制或修改澳大利亚消费者法规定且依法不得排除的消费者保障、权利或救济。如法律要求退款或其他补救措施，我们将依法提供。",
        "legal.terms.assessmentTitle": "评估服务",
        "legal.terms.assessmentBody": "一次性信息服务仅提供一般健康与保健教育信息，不属于医疗评估、诊断、治疗计划或临床分诊。提交需要用户同意，并且运营者接收端必须在线；如果接收端不可用，提交将不会被接受。",
        "legal.terms.productsTitle": "产品",
        "legal.terms.productsBody": "我们通过商城提供健康相关产品。产品描述仅供参考，不应被视为医疗建议。",
        "legal.terms.liabilityTitle": "责任限制",
        "legal.terms.liabilityBody": "对于基于本平台所提供信息做出的任何决定，我们概不负责。",
        "legal.terms.changesTitle": "条款变更",
        "legal.terms.changesBody": "我们保留随时更新或修改本条款的权利。",
        "contact.heading": "联系我们",
        "contact.subtitle": "对网站、一般健康信息或商城有疑问？",
        "contact.getInTouch": "联系方式",
        "contact.intro": "Health Management 提供营养、睡眠、运动和日常健康方面的实用教育。您也可以提交信息，获取一次性的一般健康摘要。本平台不提供医疗诊断或治疗服务。",
        "contact.emailLabel": "邮箱",
        "contact.locationLabel": "地址",
        "contact.location": "澳大利亚悉尼",
        "contact.focusLabel": "我们的专长",
        "contact.focus1": "一次性一般健康信息",
        "contact.focus2": "营养、睡眠与生活方式教育",
        "contact.focus3": "实用营养知识",
        "contact.focus4": "日常健康习惯",
        "contact.focus5": "力量、动作与健身",
        "contact.focus6": "一般健康教育",
                "contact.privacyNote": "为保护您的隐私，请勿在此联系表单中填写详细健康信息、医疗记录或密码。",
        "contact.sendMessage": "发送消息",
        "contact.nameLabel": "姓名",
        "contact.namePlaceholder": "您的姓名",
        "contact.emailFieldLabel": "邮箱",
        "contact.emailPlaceholder": "您的电子邮箱",
        "contact.subjectLabel": "主题",
        "contact.subjectPlaceholder": "消息主题",
        "contact.messageLabel": "消息内容",
        "contact.submit": "发送消息",
        "marketplace.title": "健康商城",
        "marketplace.subtitle": "浏览一般保健产品 — 所有购买均为完全自愿，且与健康评估无关。",
        "marketplace.categoryAll": "全部商品",
        "marketplace.savedOnly": "仅显示收藏",
        "marketplace.searchLabel": "搜索商品",
        "marketplace.searchPlaceholder": "搜索商品",
        "marketplace.categoryHeartHealth": "心脏健康",
        "marketplace.categoryBrainHealth": "大脑健康",
        "marketplace.categoryDigestiveHealth": "消化健康",
        "marketplace.categoryImmuneHealth": "免疫健康",
        "marketplace.categorySleep": "睡眠",
        "marketplace.categoryEnergy": "精力",
        "marketplace.categoryBoneJoint": "骨骼与关节",
        "marketplace.categoryWeightManagement": "体重管理",
        "marketplace.categoryHealthyFoods": "健康食品",
        "marketplace.addToCart": "加入购物车",
        "nav.logout": "退出登录",

        "footer.copyright": "© 2026 Health Management。保留所有权利。",
        "footer.privacy": "隐私政策",
        "footer.terms": "服务条款",
        "footer.disclaimer": "免责声明",

        "hero.tag": "一次性健康信息与健康教育",
        "hero.title.line1": "健康是一个系统。",
        "hero.title.line2": "从日常习惯开始。",
        "hero.subtitle": "了解营养、睡眠、运动与日常环境如何相互影响。您也可以提交信息，获取一次性的一般健康摘要与实用教育。",
        "hero.cta": "开始一次性信息提交",
        "hero.feature1.title": "一次性提交",
        "hero.feature1.desc": "网站不建立持续健康档案",
        "hero.feature2.title": "规则化摘要",
        "hero.feature2.desc": "不提供AI诊断",
        "hero.feature3.title": "实用健康教育",
        "hero.feature3.desc": "营养 · 运动 · 恢复",

        "process.heading": "一次性健康信息提交流程",
                "process.step1.title": "选择要提交的信息",
        "process.step1.body": "只填写本次请求相关的健康与生活方式信息。提交前请阅读说明并明确同意。",
        "process.step2.title": "一次性发送",
        "process.step2.body": "信息通过内存中继发送到已连接的运营者浏览器。如果接收端离线，提交不会被接受，也不会进入排队等待。",
        "process.step3.title": "下载至本地",
        "process.step3.body": "运营者将加密文件下载到本地电脑。网站不会把您的答案保存为持续性健康档案。",
        "process.step4.title": "获取一般健康信息",
        "process.step4.body": "反馈是用于教育的一般性、规则化健康信息，不属于诊断、治疗或临床分诊。",
        "process.note": "重要提示：如有医疗问题，请咨询合格的医疗专业人员。在澳大利亚遇到紧急情况，请拨打 000。",
        "journey.heading": "从合适的信息开始",
        "journey.card1.badge": "访客",
        "journey.card1.title": "一般健康信息概览",
        "journey.card1.desc": "根据本次提交的信息生成一般健康摘要。",
        "journey.card1.li1": "信息整理",
        "journey.card1.li2": "一次性反馈",
        "journey.card1.li3": "一般健康教育",
        "journey.card1.cta": "了解当前服务",

        "journey.card2.badge": "会员",
        "journey.card2.title": "一次性健康信息整理",
        "journey.card2.desc": "对您本次提交的健康与生活方式信息进行结构化整理。",
        "journey.card2.li1": "生活方式信息",
        "journey.card2.li2": "饮食与睡眠背景",
        "journey.card2.li3": "一般健康信息",
        "journey.card2.cta": "一次性付费 — US$200",

        "journey.card3.badge": "VIP",
        "journey.card3.title": "扩展生活方式摘要",
        "journey.card3.desc": "更全面地整理本次提交的信息，并提供一般性教育内容。",
        "journey.card3.li1": "生活方式背景",
        "journey.card3.li2": "营养教育",
        "journey.card3.li3": "运动教育",
        "journey.card3.li4": "结构化摘要",
        "journey.card3.li5": "一般健康信息",
        "journey.card3.cta": "升级 — US$100",
        // Text labels and accessible descriptions inside SVG illustrations.
        "art.home.title": "人体健康的整合视图",
        "art.home.desc": "中央人物与营养、睡眠、运动和环境相连接，网络结构代表相互作用的身体系统。",
        "art.home.tag": "人体健康 · 相互关联的系统",
        "art.home.nutrition.title": "营养",
        "art.home.nutrition.subtitle": "我们摄入什么",
        "art.home.nutrition.note": "食物 · 营养素 · 水分",
        "art.home.sleep.title": "睡眠",
        "art.home.sleep.subtitle": "身体何时恢复",
        "art.home.sleep.note": "休息 · 节律 · 恢复",
        "art.home.movement.title": "运动",
        "art.home.movement.subtitle": "我们如何活动",
        "art.home.movement.note": "力量 · 灵活性 · 活动",
        "art.home.environment.title": "环境",
        "art.home.environment.subtitle": "我们生活的环境",
        "art.home.environment.note": "空气 · 温度 · 日常模式",
        "art.home.response": "整合后的反应",
        "art.market.title": "均衡的日常营养食物",
        "art.market.desc": "一碗精心搭配的谷物、彩色蔬菜、豆类、种子和绿叶蔬菜，体现实用的饮食选择。",
        "art.market.tag": "天然食物 · 实用选择",











        "education.title": "教育",
        "education.index.title": "教育内容索引",
        "education.index.searchLabel": "搜索主题标题",
        "education.index.searchPlaceholder": "输入主题名称",
        "education.index.navLabel": "教育内容索引",
        "education.index.noResults": "没有找到匹配的主题。",
        "education.progress.summary": "已阅读章节",
        "education.progress.markRead": "标记为已读",
        "education.progress.progressLabel": "教育内容阅读进度",

        "education.card1.title": "理解人体系统",
        "education.card1.body": "学习健康、人体系统、运动、恢复与日常习惯的基础知识。",
        "education.next": "进入健身",
        "education.card2.title": "把知识连接到实践",
        "education.card2.body": "运用清晰的原则，逐步建立明智、可持续的训练方式。",










        "education.fitness.title": "健身",

        "education.nutrition.title": "营养学",

        "education.biology.title": "人体生物学",
        "education.biology.body": "探索细胞、器官以及调节人体的各个系统。",
        "education.foodSafety.title": "食品安全",

        "education.recovery.title": "睡眠与恢复",
        "education.recovery.body": "了解睡眠、恢复以及人体的日常调节。",
        "education.systems.title": "健康系统",
        "education.systems.body": "通过反馈、调节和日常习惯，理解人体系统之间的联系。",
        "admin.title": "管理后台",
        "admin.accessDenied": "您没有权限访问此页面。",
        "admin.home": "返回首页",
        "admin.tab.products": "商品",
        "admin.tab.categories": "分类",
        "admin.tab.suppliers": "供应商",
        "admin.tab.purchaseOrders": "采购订单",
        "admin.tab.orders": "客户订单",
        "admin.tab.operators": "运营人员",
        "admin.tab.operations": "运营总览",
        "admin.operations.ordersTitle": "订单运营",
        "admin.operations.ordersIntro": "这里只显示订单汇总数量。客户详细资料仍保留在现有订单页面。",
        "admin.operations.totalOrders": "订单总数",
        "admin.operations.pendingPayment": "待付款",
        "admin.operations.paidOrders": "已付款",
        "admin.operations.awaitingDispatch": "待发货",
        "admin.operations.shippedOrders": "已发货",
        "admin.operations.deliveredOrders": "已送达",
        "admin.operations.ordersLoading": "正在加载订单汇总…",
        "admin.operations.ordersUpdated": "订单汇总已更新。",
        "admin.operations.ordersError": "无法加载订单汇总。",
        "admin.operations.appEnvironment": "应用运行模式",
        "admin.operations.productionMode": "生产环境",
        "admin.operations.nonProductionMode": "非生产环境",
        "admin.operations.servicesTitle": "服务配置",
        "admin.operations.servicesIntro": "配置指示不代表已对第三方服务执行实时交易测试。",
        "admin.operations.apiDatabase": "API 与数据库",
        "admin.operations.stripe": "Stripe 凭据",
        "admin.operations.stripeWebhook": "Stripe Webhook 密钥",
        "admin.operations.email": "邮件配置",
        "admin.operations.rateLimit": "共享请求限流",
        "admin.operations.servicesLoading": "正在检查服务配置…",
        "admin.operations.servicesUpdated": "配置状态已检查。",
        "admin.operations.refresh": "刷新状态",
        "admin.operations.lastChecked": "上次检查：",
        "admin.operations.servicesPartial": "部分服务检查未能完成。",
        "admin.operations.servicesError": "无法检查服务配置。",
        "admin.operations.checking": "检查中…",
        "admin.operations.configured": "已配置",
        "admin.operations.notConfigured": "未配置",
        "admin.operations.unavailable": "无法获取",
        "admin.operations.enquiriesTitle": "联系咨询",
        "admin.operations.enquiriesBody": "联系表单消息会发送至已配置的提交邮箱。网站不会保存咨询内容，也不提供站内咨询历史记录。",
        "admin.operations.enquiriesNote": "请在邮箱中查看新消息；不要将咨询内容添加到健康评估记录中。",
        "admin.operator.addTitle": "添加运营人员",
        "admin.operator.help": "创建员工账户，并仅授予完成日常工作所需的权限。之后可以随时调整权限。",
        "admin.operator.firstName": "名",
        "admin.operator.lastName": "姓",
        "admin.operator.email": "电子邮箱",
        "admin.operator.temporaryPassword": "临时密码",
        "admin.operator.addButton": "添加运营人员",
        "admin.operator.searchLabel": "查找运营人员",
        "admin.operator.searchPlaceholder": "按姓名或邮箱搜索",
        "admin.operator.name": "姓名",
        "admin.operator.role": "角色",
        "admin.operator.permissions": "权限",
        "admin.operator.none": "暂时没有运营人员。",
        "admin.operator.matches": "匹配的运营人员",
        "admin.operator.saving": "正在保存权限更改…",
        "admin.operator.saved": "权限已保存。",
        "admin.operator.saveFailed": "无法保存权限。已撤销本次更改。",
        "admin.operator.removeConfirm": "确定要移除此运营人员的后台访问权限吗？",
        "admin.operator.removed": "已移除运营人员的后台访问权限。",
        "admin.operator.creating": "正在创建运营人员…",
        "admin.operator.created": "运营人员账户已创建。",
        "admin.operator.you": "（您）",
        "admin.operator.fullAccess": "全部权限",
        "admin.operator.remove": "移除",
        "admin.role.signedIn": "当前登录：",
        "admin.role.super": "超级管理员",
        "admin.role.operator": "运营人员",
        "admin.permission.products": "可管理商城商品",
        "admin.permission.orders": "可管理客户订单和配送",
        "admin.permission.reports": "报表（目前不可用）",
        "admin.permission.suppliers": "可管理供应商客户关系记录",
        "admin.permission.productsShort": "商品",
        "admin.permission.ordersShort": "订单与配送",
        "admin.permission.suppliersShort": "供应商管理",
        "auth.loginTitle": "账户登录",
        "auth.signupTitle": "创建账户",
        "auth.email": "电子邮箱",
        "auth.emailPlaceholder": "name@example.com",
        "auth.password": "密码",
        "auth.passwordPlaceholder": "请输入密码",
        "auth.passwordMinPlaceholder": "至少 8 个字符",
        "auth.confirmPassword": "确认密码",
        "auth.confirmPlaceholder": "再次输入密码",
        "auth.fullName": "姓名",
        "auth.namePlaceholder": "请输入姓名",
        "auth.loginButton": "登录",
        "auth.signupButton": "注册",
        "auth.noAccount": "还没有账户？",
        "auth.signupLink": "注册",
        "auth.haveAccount": "已经有账户？",
        "auth.loginLink": "登录",
        "assessment.formTitle": "本次提交的信息",
        "assessment.formIntro": "填写您希望提交的健康与生活方式信息。本表单不支持上传文件。",
        "assessment.detailedAnalysis": "详细分析",
        "assessment.basicInfo": "基本信息（选填）",
        "assessment.basicInfoIntro": "只填写与本次提交相关的信息。",
        "assessment.age": "年龄",
        "assessment.height": "身高（厘米）",
        "assessment.weight": "体重（千克）",
        "assessment.medicalBackground": "健康背景（选填）",
        "assessment.medicalIntro": "仅填写您希望运营人员查看的信息。",
        "assessment.conditions": "现有健康状况",
        "assessment.surgery": "既往手术或住院治疗",
        "assessment.allergies": "过敏与敏感情况",
        "assessment.medicines": "目前使用的药物与补充剂",
        "assessment.nutritionLog": "每日饮食记录",
        "assessment.breakfast": "早餐（时间／食物）",
        "assessment.lunch": "午餐（时间／食物）",
        "assessment.dinner": "晚餐（时间／食物）",
        "assessment.sleepTime": "睡眠与起床时间",
        "assessment.exercise": "运动与身体活动",
        "assessment.stress": "压力、工作与日常作息",
        "assessment.measurements": "测量数据（选填）",
        "assessment.measurementsIntro": "如有近期测量数据，请填写数值、单位和日期。",
        "assessment.results": "血压、心率、体温、血糖或其他结果",
        "assessment.goals": "健康目标（选填）",
        "assessment.goalsQuestion": "您希望改善或了解什么？",
        "assessment.consentTitle": "提交与知情同意",
        "assessment.consentProcess": "您的回答通过 HTTPS 发送至 API，并在内存中转发至已认证的运营人员管理浏览器。该浏览器会在本地下载前使用 AES-256-GCM 加密文件。API 会临时处理明文；网站不会建立健康档案数据库记录或持久队列。运营人员必须在线，并应确认文件已保存。",
        "assessment.privacyBefore": "提交前请阅读隐私政策，了解您的信息如何处理和保留。",
        "assessment.agree": "我同意将所填写的健康信息发送给 Health Management 运营人员审核，并以加密文件形式下载到运营人员的电脑。",
        "assessment.summaryTitle": "您的健康生活摘要",
        "assessment.summaryDisclaimer": "根据您提供的信息生成，不构成医疗诊断。",
        "assessment.oneoffTitle": "一次性健康信息提交",
        "assessment.oneoffIntro": "提交健康与生活方式信息，以获得一次性的一般健康生活反馈。您无需建立健康档案。",
        "assessment.noHistory": "您的详细回答仅用于本次请求，不会作为健康档案保存在网站数据库中。这不是医疗诊断。",
        "assessment.submitGeneral": "提交并获取一般健康生活摘要",
        "assessment.memberTitle": "健康评估",
        "assessment.memberIntro": "根据您的症状、饮食和睡眠信息，获取更完整的一次性健康生活摘要。这不是医疗评估或诊断。",
        "assessment.submitMember": "提交并获取会员健康生活摘要",
        "assessment.vipUpsell": "需要 VIP 一次性健康生活摘要吗？",
        "assessment.vipUpgrade": "升级 — $100",
        "assessment.vipTitle": "健康评估",
        "assessment.vipIntro": "根据您填写的信息（包括生活方式背景）生成更完整的一次性健康生活摘要。此摘要不预测医疗风险，也不提供诊断。",
        "assessment.submitVip": "提交并获取扩展健康生活摘要",
        "education.nav.publicHealth": "公共卫生与预防",
        "education.nav.biology": "人体生物学与生理学",
        "education.nav.diseases": "疾病与病理生理学",
        "education.nav.diagnostics": "诊断与生物标志物",
        "education.nav.performance": "人体表现与生活方式",
        "education.nav.technology": "健康技术与系统",
        "education.nav.research": "科学研究与证据",
        "education.publicHealth.title": "公共卫生与预防框架",

        "education.oral.title": "口腔健康管理",

        "education.detox.title": "身体系统",

        "education.foundation.eyebrow": "学习方法",
        "education.foundation.title": "一个相互连接的健康框架",
        "education.foundation.body": "学习科学原理，理解作用机制，应用实际控制方法，并持续评估结果。人体生物学、睡眠与恢复将贯穿这六大学习领域。",
    },

        // About page
        "about.eyebrow": "关于 Health Management",
        "about.heroTitle": "健康因人而异。更好的理解始于更好的信息。",
        "about.heroIntro": "Health Management 将健康服务、相关产品和实用教育结合起来。我们通过结构化分析与指导理解日常健康信息，同时认识到每个人的身体反应可能不同。",
        "about.philosophyTitle": "我们的理念",
        "about.philosophyBody": "相同的食物、活动或日常习惯，可能对不同的人产生不同影响。健康受到多种相互作用因素影响，包括营养、睡眠、运动、环境和个人生理特点。我们鼓励从整体角度理解健康，而不是只依赖单一指标或孤立因素。",
        "about.step1": "不同的信息输入",
        "about.step2": "个体不同的反应",
        "about.step3": "更明智的健康决策",
        "about.systemTitle": "我们的整合方法",
        "about.systemBody": "我们的健康管理框架整合个人观察、生活方式信息和相关测量数据。这些信息经过整理和审阅，帮助人们更清楚地理解自身情况，并考虑下一步行动。",
        "about.systemCard1Title": "健康信息",
        "about.systemCard1Body": "相关症状、日常习惯、个人观察和现有测量数据。",
        "about.systemCard2Title": "结构化分析",
        "about.systemCard2Body": "整理信息、解释一般性关联，并识别可能需要进一步关注的主题。",
        "about.systemCard3Title": "实用指导",
        "about.systemCard3Body": "提供一般性教育背景，帮助人们考虑适当的下一步行动。",
        "about.systemNote": "Homepage 上的完整监测与分析流程图展示的是更广泛的平台构想。持续可穿戴设备监测或自动图像分析等部分功能仍属于概念或未来可能性，并不代表目前已提供这些服务。",
        "about.businessTitle": "我们提供什么",
        "about.businessIntro": "Health Services 是我们的核心业务，Marketplace 和 Education Hub 为配套业务。",
        "about.serviceTitle": "健康服务",
        "about.serviceBody": "我们的核心业务：目前提供一次性健康信息与健康教育整理服务，并明确服务范围和隐私边界。",
        "about.serviceLink": "了解健康服务",
        "about.marketTitle": "健康商城",
        "about.marketBody": "配套业务，提供精选健康相关产品。产品购买为自愿选择，并与健康信息服务分开。",
        "about.marketLink": "访问商城",
        "about.educationTitle": "教育中心",
        "about.educationBody": "配套业务，提供实用健康与科学学习材料，包括数字 PDF、视频和结构化学习资源。",
        "about.educationLink": "浏览教育中心",
        "about.methodTitle": "我们如何开发内容",
        "about.method1Title": "研究与审核",
        "about.method1Body": "我们通过科学资料和结构化研究开发内容，再由人工审核其清晰度、准确性和适用范围。",
        "about.method2Title": "实用表达",
        "about.method2Body": "我们将信息整理成清晰的解释、视觉材料和适合不同受众的实用学习形式。",
        "about.boundariesTitle": "重要服务边界",
        "about.boundariesBody": "本网站内容及目前提供的信息服务属于一般健康与教育信息，不能替代医疗咨询、诊断、治疗或紧急医疗服务。临床决定应由具备适当资质的医疗专业人员作出。",

    ja: {
                        "assessment.keywordPrompt": "キーワードによる安全上の注意（医療リスク評価ではありません）",
        "assessment.privacyNotePrefix": "送信する前に",
        "assessment.privacyPolicyLink": "プライバシーポリシー",
        "assessment.privacyNoteSuffix": "を読み、情報の取り扱いと保存について確認してください。",
        "assessment.consentStatement": "私は、今回の個別ウェルネス情報レビューのために Health Management が入力した健康情報を収集・利用し、権限を付与された運営担当者に開示することに明示的に同意します。プライバシーポリシーを読みました。",
        "account.note": "アカウントはログインと注文関連の機能に使用します。健康情報は一回ごとの依頼で別途送信され、ウェブサイトのアカウントに健康履歴として保存されません。",
                "brand.name": "Health Management",
        "nav.home": "ホーム",
        "a11y.skipToMain": "メインコンテンツへスキップ",
        "a11y.changeLanguage": "言語を変更",
        "nav.assessment": "健康評価",
        "nav.marketplace": "マーケットプレイス",
        "nav.education": "教育",
        "nav.fitnessOverview": "フィットネス概要",
        "nav.fitness": "フィットネス",
        "nav.strength": "筋力",
        "nav.control": "動作コントロール",
        "nav.power": "パワー（瞬発力）",
        "nav.contact": "お問い合わせ",
        "nav.login": "ログイン",
        "nav.account": "アカウント",
        "nav.myAssessments": "マイ評価",
        "nav.myOrders": "マイ注文",
        "nav.admin": "管理ダッシュボード",
        "nav.myAccount": "マイアカウント",
        "account.dashboard.eyebrow": "アカウント概要",
        "account.dashboard.title": "マイアカウント",
        "account.dashboard.intro": "会員プラン、Educationの利用権限、最近の注文をまとめて確認できます。",
        "account.dashboard.refresh": "更新",
        "account.dashboard.loading": "アカウント情報を読み込んでいます…",
        "account.dashboard.profileKicker": "個人情報",
        "account.dashboard.profile": "プロフィール",
        "account.dashboard.name": "氏名",
        "account.dashboard.email": "メールアドレス",
        "account.dashboard.plan": "アカウントプラン",
        "account.dashboard.learningKicker": "学習アクセス",
        "account.dashboard.education": "Educationメンバーシップ",
        "account.dashboard.manageEducation": "Educationメンバーシップを管理",
        "account.dashboard.ordersKicker": "購入履歴",
        "account.dashboard.orders": "注文履歴",
        "account.dashboard.ordersIntro": "支払いと配送の進捗を確認できます。",
        "account.dashboard.shop": "マーケットプレイスへ",
        "account.dashboard.loadingOrders": "注文を読み込んでいます…",
        "account.dashboard.loaded": "アカウント情報が更新されました。",
        "account.dashboard.partialError": "一部の情報を読み込めませんでした。再読み込みしてください。",
        "account.dashboard.sessionExpired": "セッションの有効期限が切れました。再度ログインしてください。",
        "account.dashboard.planFree": "無料",
        "account.dashboard.planMember": "メンバー",
        "account.dashboard.planVip": "VIP",
        "account.dashboard.educationActive": "有効",
        "account.dashboard.educationCancel": "現在の請求期間終了まで有効です",
        "account.dashboard.educationReview": "支払いの確認が必要です",
        "account.dashboard.educationPastDue": "支払い情報をご確認ください",
        "account.dashboard.educationInactive": "有効なEducationサブスクリプションはありません",
        "account.dashboard.periodEnd": "現在の期間終了日",
        "account.dashboard.ordersEmpty": "注文はまだありません。",
        "account.dashboard.ordersUnavailable": "注文履歴を一時的に取得できません。",
        "account.dashboard.order": "注文",
        "account.dashboard.items": "商品",
        "account.dashboard.payment": "支払い",
        "account.dashboard.delivery": "配送",
        "account.dashboard.tracking": "配送を追跡",
        "account.dashboard.itemFallback": "商品",
        "account.dashboard.orderDate": "注文日",
        "account.dashboard.statusPaid": "支払い済み",
        "account.dashboard.statusPending": "処理中",
        "account.dashboard.statusCanceled": "キャンセル",
        "account.dashboard.statusFailed": "支払い失敗",
        "account.dashboard.statusRefunded": "返金済み",
        "account.dashboard.statusPreparing": "準備中",
        "account.dashboard.statusShipped": "発送済み",
        "account.dashboard.statusDelivered": "配達済み",































































































        "fitness.contactCta": "詳しくはお問い合わせください",
        "legal.disclaimer.title": "免責事項",
        "legal.disclaimer.p1": "本プラットフォームは一般的な健康およびウェルネス情報のみを提供します。",
        "legal.disclaimer.p2": "当社は医療上のアドバイス、診断、または治療を提供するものではありません。",
        "legal.disclaimer.p3": "提供される情報は、専門的な医療アドバイス、診断、または治療の代替となるものではありません。",
        "legal.disclaimer.p4": "医療上の懸念については、必ず資格を持つ医療提供者にご相談ください。",
        "legal.disclaimer.p5": "健康上の懸念がある場合は、資格を持つ医療専門家に相談してください。オーストラリアで緊急の場合は000に電話してください。このウェブサイトの利用によって緊急の医療を遅らせないでください。",
        "legal.privacy.title": "プライバシーポリシー",
        "legal.privacy.updated": "最終更新日：2026年",
        "legal.privacy.intro": "本プライバシーポリシーは、お客様が本プラットフォームをご利用の際に、当社がどのように情報を収集、使用、保護するかを説明するものです。",
        "legal.privacy.collectTitle": "収集する情報",
        "legal.privacy.collectBody": "当社は、お名前、メールアドレス、および評価サービスのご利用時に任意でご提供いただく健康関連情報を含む、個人情報を収集する場合があります。",
        "legal.privacy.useTitle": "情報の利用方法",
        "legal.privacy.useIntro": "お客様の情報は以下の目的で使用されます：",
        "legal.privacy.useLi1": "パーソナライズされた健康・ウェルネスに関する情報の提供",
        "legal.privacy.useLi2": "安全な決済処理",
        "legal.privacy.useLi3": "サービスおよびユーザー体験の向上",
        "legal.privacy.paymentTitle": "決済処理",
        "legal.privacy.paymentBody": "すべてのお支払いはStripeにより安全に処理されます。当社はお客様の決済情報を保存しません。",
                "legal.privacy.providersTitle": "サービス提供者とデータの保管場所",
        "legal.privacy.providersBody": "公開ウェブサイトの配信にはGitHub Pages、APIホスティングにはRender、アカウントと商取引データにはSupabase、支払いにはStripe、お問い合わせフォームの送信にはWeb3Formsを使用します。サービスの所在地や設定によって、技術情報やアカウント情報がオーストラリア国外で処理される場合があります。健康質問票の回答は、病歴記録としてウェブサイトのアカウント・商取引データベースに保存されません。各サービス提供者が処理する情報には、それぞれのプライバシー条件も適用されます。",
        "legal.privacy.retentionTitle": "データの保持",
        "legal.privacy.retentionBody": "アカウント、注文、支払い状況、取引記録は、サービス運営および会計、税務、安全、紛争対応、法的義務を満たすために合理的に必要な期間保持される場合があります。健康質問票の内容はバックエンドの中継で一時的に処理され、受領確認後、運営者が暗号化されたローカルファイルとしてダウンロードする場合があります。ローカルファイルと復号済みコピーの保持・削除は運営者が管理します。技術ログには限られたメタデータが含まれる場合があり、サービス提供者の保持設定が適用されます。",
        "legal.privacy.sharingTitle": "データの共有",
        "legal.privacy.sharingBody": "当社はお客様の個人データを販売または貸与することはありません。プラットフォームの運営に必要な信頼できる第三者サービスと、限定的なデータを共有する場合があります。",
        "legal.privacy.securityTitle": "データセキュリティ",
        "legal.privacy.securityBody": "当社はお客様の情報を保護するために合理的な措置を講じますが、絶対的な安全性を保証するものではありません。",
        "legal.privacy.rightsTitle": "お客様の権利",
        "legal.privacy.rightsBody": "お客様は、当社にご連絡いただくことで、ご自身の個人データへのアクセス、訂正、削除を請求することができます。",
        "legal.privacy.contactTitle": "お問い合わせ",
        "legal.privacy.contactBody": "ご不明な点がございましたら、以下までお問い合わせください：",
        "legal.terms.title": "利用規約",
        "legal.terms.updated": "最終更新日：2026年",
        "legal.terms.intro": "本プラットフォームにアクセスまたは利用することにより、以下の規約に同意したものとみなされます：",
        "legal.terms.useTitle": "サービスの利用",
        "legal.terms.useBody": "お客様は、本プラットフォームを合法的な目的のみに利用し、正確な情報を提供することに同意するものとします。",
        "legal.terms.paymentsTitle": "お支払い",
        "legal.terms.paymentsBody": "支払いはStripeを通じて処理され、価格は決済前に表示されます。本規約は、オーストラリア消費者法に基づき法的に排除できない消費者保証、権利、救済を排除、制限、変更するものではありません。法律上必要な返金その他の救済を提供します。",
        "legal.terms.assessmentTitle": "評価サービス",
        "legal.terms.assessmentBody": "一回限りの情報サービスは、一般的なウェルネス教育情報のみを提供します。医療評価、診断、治療計画、臨床トリアージではありません。送信には同意と、運営者側の受信画面がオンラインであることが必要です。受信できない場合、送信は受け付けられません。",
        "legal.terms.productsTitle": "製品",
        "legal.terms.productsBody": "当社はマーケットプレイスを通じてウェルネス関連製品を提供しています。製品説明は情報提供のみを目的としており、医療アドバイスとみなされるべきではありません。",
        "legal.terms.liabilityTitle": "責任の制限",
        "legal.terms.liabilityBody": "本プラットフォームが提供する情報に基づいて下されたいかなる決定についても、当社は責任を負いません。",
        "legal.terms.changesTitle": "変更",
        "legal.terms.changesBody": "当社はいつでも本規約を更新または変更する権利を有します。",
        "contact.heading": "お問い合わせ",
        "contact.subtitle": "ウェブサイト、一般的な健康情報、マーケットプレイスについてのお問い合わせ",
        "contact.getInTouch": "お問い合わせ先",
        "contact.intro": "Health Managementは、栄養、睡眠、運動、日常の健康に関する実用的な教育情報を提供します。情報を送信すると、一回限りの一般的なウェルネス概要を受け取れます。医療診断や治療は提供しません。",
        "contact.emailLabel": "メール",
        "contact.locationLabel": "所在地",
        "contact.location": "オーストラリア、シドニー",
        "contact.focusLabel": "私たちの強み",
        "contact.focus1": "一回限りの一般的な健康情報",
        "contact.focus2": "栄養・睡眠・生活習慣の教育",
        "contact.focus3": "実用的な栄養情報",
        "contact.focus4": "日常の健康習慣",
        "contact.focus5": "筋力・動作・フィットネス",
        "contact.focus6": "一般的な健康教育",
                "contact.privacyNote": "プライバシー保護のため、このお問い合わせフォームには詳細な健康情報、医療記録、パスワードを入力しないでください。",
        "contact.sendMessage": "メッセージを送信",
        "contact.nameLabel": "お名前",
        "contact.namePlaceholder": "お名前を入力",
        "contact.emailFieldLabel": "メール",
        "contact.emailPlaceholder": "メールアドレスを入力",
        "contact.subjectLabel": "件名",
        "contact.subjectPlaceholder": "メッセージの件名",
        "contact.messageLabel": "メッセージ",
        "contact.submit": "メッセージを送信",
        "marketplace.title": "マーケットプレイス",
        "marketplace.subtitle": "一般的なウェルネス製品をご覧いただけます。すべての購入は完全に任意で、健康評価とは関係ありません。",
        "marketplace.categoryAll": "すべての商品",
        "marketplace.savedOnly": "お気に入りのみ表示",
        "marketplace.searchLabel": "商品を検索",
        "marketplace.searchPlaceholder": "商品を検索",
        "marketplace.categoryHeartHealth": "心臓の健康",
        "marketplace.categoryBrainHealth": "脳の健康",
        "marketplace.categoryDigestiveHealth": "消化の健康",
        "marketplace.categoryImmuneHealth": "免疫の健康",
        "marketplace.categorySleep": "睡眠",
        "marketplace.categoryEnergy": "エネルギー",
        "marketplace.categoryBoneJoint": "骨と関節",
        "marketplace.categoryWeightManagement": "体重管理",
        "marketplace.categoryHealthyFoods": "ヘルシーフード",
        "marketplace.addToCart": "カートに追加",
        "nav.logout": "ログアウト",

        "footer.copyright": "© 2026 Health Management. 無断複写・転載を禁じます。",
        "footer.privacy": "プライバシーポリシー",
        "footer.terms": "利用規約",
        "footer.disclaimer": "免責事項",

        "hero.tag": "一回限りの健康情報とウェルネス教育",
        "hero.title.line1": "健康はひとつのシステム。",
        "hero.title.line2": "毎日の習慣から始めよう。",
        "hero.subtitle": "栄養、睡眠、運動、日常環境がどのように関係するかを学びましょう。情報を送信すると、一回限りの一般的なウェルネス概要と実用的な教育情報を受け取れます。",
        "hero.cta": "一回限りの情報送信を始める",
        "hero.feature1.title": "一回限りの送信",
        "hero.feature1.desc": "ウェブサイトに継続的な健康履歴を作成しません",
        "hero.feature2.title": "ルールベースの概要",
        "hero.feature2.desc": "AI診断は提供しません",
        "hero.feature3.title": "実用的な健康教育",
        "hero.feature3.desc": "栄養・運動・回復",

        "process.heading": "一回限りの健康情報送信フロー",
                "process.step1.title": "共有する情報を選ぶ",
        "process.step1.body": "今回の依頼に関係する健康・生活習慣の情報だけを入力してください。送信前に説明を読み、同意してください。",
        "process.step2.title": "一回限りで送信",
        "process.step2.body": "情報はメモリ上の中継を通じて、接続中の運営者ブラウザーに送られます。受信側がオフラインの場合、送信は受け付けられず、保留もされません。",
        "process.step3.title": "ローカルにダウンロード",
        "process.step3.body": "運営者は暗号化ファイルをローカルコンピューターにダウンロードします。ウェブサイトは回答を継続的な健康履歴として保存しません。",
        "process.step4.title": "一般的な情報を受け取る",
        "process.step4.body": "回答は教育目的の一般的なルールベースのウェルネス情報です。診断、治療、臨床トリアージではありません。",
        "process.note": "重要：医療上の懸念については、資格を持つ医療専門家に相談してください。オーストラリアで緊急の場合は000に電話してください。",
        "journey.heading": "目的に合った情報から始める",
        "journey.card1.badge": "ゲスト",
        "journey.card1.title": "一般的な健康情報の概要",
        "journey.card1.desc": "今回送信された情報に基づく一般的な概要です。",
        "journey.card1.li1": "情報の整理",
        "journey.card1.li2": "一回限りのフィードバック",
        "journey.card1.li3": "一般的な健康教育",
        "journey.card1.cta": "サービス内容を見る",

        "journey.card2.badge": "会員",
        "journey.card2.title": "一回限りの健康情報レビュー",
        "journey.card2.desc": "今回送信された健康・生活習慣情報を整理した概要です。",
        "journey.card2.li1": "生活習慣の情報",
        "journey.card2.li2": "食事と睡眠の背景",
        "journey.card2.li3": "一般的な健康情報",
        "journey.card2.cta": "一回限り — US$200",

        "journey.card3.badge": "VIP",
        "journey.card3.title": "拡張ライフスタイル概要",
        "journey.card3.desc": "今回の情報をより詳しく整理し、一般的な教育情報を提供します。",
        "journey.card3.li1": "生活習慣の背景",
        "journey.card3.li2": "栄養教育",
        "journey.card3.li3": "運動教育",
        "journey.card3.li4": "構造化された概要",
        "journey.card3.li5": "一般的な健康情報",
        "journey.card3.cta": "アップグレード — US$100",
        // Text labels and accessible descriptions inside SVG illustrations.
        "art.home.title": "人間の健康を統合的に見る",
        "art.home.desc": "中央の人物は栄養、睡眠、運動、環境とつながり、ネットワークは相互に作用する身体システムを表しています。",
        "art.home.tag": "人間の健康 · つながるシステム",
        "art.home.nutrition.title": "栄養",
        "art.home.nutrition.subtitle": "体に取り入れるもの",
        "art.home.nutrition.note": "食べ物 · 栄養素 · 水分",
        "art.home.sleep.title": "睡眠",
        "art.home.sleep.subtitle": "回復する時間",
        "art.home.sleep.note": "休息 · リズム · 回復",
        "art.home.movement.title": "運動",
        "art.home.movement.subtitle": "体の動かし方",
        "art.home.movement.note": "筋力 · 可動性 · 活動",
        "art.home.environment.title": "環境",
        "art.home.environment.subtitle": "暮らす場所",
        "art.home.environment.note": "空気 · 温度 · 日々の環境",
        "art.home.response": "統合された反応",
        "art.market.title": "毎日のバランスのよい食事",
        "art.market.desc": "穀物、色とりどりの野菜、豆類、種子、葉物野菜を盛り合わせた、実践的な食事選択を表すボウルです。",
        "art.market.tag": "自然な食品 · 実践的な選択",











        "education.title": "教育",
        "education.index.title": "教育コンテンツ一覧",
        "education.index.searchLabel": "セクション名を検索",
        "education.index.searchPlaceholder": "トピックを入力",
        "education.index.navLabel": "教育セクション一覧",
        "education.index.noResults": "一致するセクションがありません。",
        "education.progress.summary": "読了したセクション",
        "education.progress.markRead": "読了としてマーク",
        "education.progress.progressLabel": "教育コンテンツの読書進捗",

        "education.card1.title": "身体システムを理解する",
        "education.card1.body": "健康、身体システム、運動、回復、日常習慣の基礎を学びます。",
        "education.next": "フィットネスへ進む",
        "education.card2.title": "知識を実践につなげる",
        "education.card2.body": "明確な原則に基づき、無理なく継続できるトレーニングを選びます。",










        "education.fitness.title": "フィットネス",

        "education.nutrition.title": "栄養学",

        "education.biology.title": "人体生物学",
        "education.biology.body": "細胞、器官、そして人体を調節する各システムを学びます。",
        "education.foodSafety.title": "食品安全",

        "education.recovery.title": "睡眠と回復",
        "education.recovery.body": "睡眠、回復、そして身体の日々の調節機能を理解します。",
        "education.systems.title": "健康システム",
        "education.systems.body": "フィードバック、調節、日常習慣を通じて身体システムのつながりを理解します。",
        "admin.title": "管理ダッシュボード",
        "admin.accessDenied": "このページへのアクセス権限がありません。",
        "admin.home": "ホームに戻る",
        "admin.tab.products": "商品",
        "admin.tab.categories": "カテゴリー",
        "admin.tab.suppliers": "仕入先",
        "admin.tab.purchaseOrders": "発注書",
        "admin.tab.orders": "注文",
        "admin.tab.operators": "運営スタッフ",
        "admin.tab.operations": "運営概要",
        "admin.operations.ordersTitle": "注文管理",
        "admin.operations.ordersIntro": "ここには注文の集計件数のみを表示します。顧客の詳細情報は既存の注文画面に残ります。",
        "admin.operations.totalOrders": "注文総数",
        "admin.operations.pendingPayment": "支払い待ち",
        "admin.operations.paidOrders": "支払い済み",
        "admin.operations.awaitingDispatch": "発送待ち",
        "admin.operations.shippedOrders": "発送済み",
        "admin.operations.deliveredOrders": "配達済み",
        "admin.operations.ordersLoading": "注文集計を読み込んでいます…",
        "admin.operations.ordersUpdated": "注文集計を更新しました。",
        "admin.operations.ordersError": "注文集計を読み込めませんでした。",
        "admin.operations.appEnvironment": "アプリケーション環境",
        "admin.operations.productionMode": "本番環境",
        "admin.operations.nonProductionMode": "非本番環境",
        "admin.operations.servicesTitle": "サービス設定",
        "admin.operations.servicesIntro": "設定状況の表示は、外部サービスへのリアルタイム取引テストを意味しません。",
        "admin.operations.apiDatabase": "API とデータベース",
        "admin.operations.stripe": "Stripe 認証情報",
        "admin.operations.stripeWebhook": "Stripe Webhook シークレット",
        "admin.operations.email": "メール設定",
        "admin.operations.rateLimit": "共有レート制限",
        "admin.operations.servicesLoading": "サービス設定を確認しています…",
        "admin.operations.servicesUpdated": "設定状況を確認しました。",
        "admin.operations.refresh": "状態を更新",
        "admin.operations.lastChecked": "最終確認：",
        "admin.operations.servicesPartial": "一部のサービス確認を完了できませんでした。",
        "admin.operations.servicesError": "サービス設定を確認できませんでした。",
        "admin.operations.checking": "確認中…",
        "admin.operations.configured": "設定済み",
        "admin.operations.notConfigured": "未設定",
        "admin.operations.unavailable": "取得不可",
        "admin.operations.enquiriesTitle": "お問い合わせ",
        "admin.operations.enquiriesBody": "お問い合わせフォームのメッセージは設定済みの受信メールアドレスに送信されます。ウェブサイトには問い合わせ内容や履歴は保存されません。",
        "admin.operations.enquiriesNote": "新着メッセージはメールボックスで確認してください。お問い合わせ内容を健康評価記録に追加しないでください。",
        "admin.operator.addTitle": "運営スタッフを追加",
        "admin.operator.help": "スタッフ用アカウントを作成し、日常業務に必要な権限だけを付与します。権限は後から変更できます。",
        "admin.operator.firstName": "名",
        "admin.operator.lastName": "姓",
        "admin.operator.email": "メールアドレス",
        "admin.operator.temporaryPassword": "仮パスワード",
        "admin.operator.addButton": "スタッフを追加",
        "admin.operator.searchLabel": "スタッフを検索",
        "admin.operator.searchPlaceholder": "氏名またはメールアドレスで検索",
        "admin.operator.name": "氏名",
        "admin.operator.role": "役割",
        "admin.operator.permissions": "権限",
        "admin.operator.none": "登録されたスタッフはいません。",
        "admin.operator.matches": "一致したスタッフ",
        "admin.operator.saving": "権限を保存しています…",
        "admin.operator.saved": "権限を保存しました。",
        "admin.operator.saveFailed": "権限を保存できませんでした。変更を元に戻しました。",
        "admin.operator.removeConfirm": "このスタッフの管理画面へのアクセス権を削除しますか？",
        "admin.operator.removed": "スタッフの管理アクセス権を削除しました。",
        "admin.operator.creating": "スタッフを作成しています…",
        "admin.operator.created": "スタッフアカウントを作成しました。",
        "admin.operator.you": "（自分）",
        "admin.operator.fullAccess": "すべての権限",
        "admin.operator.remove": "削除",
        "admin.role.signedIn": "ログイン中：",
        "admin.role.super": "スーパー管理者",
        "admin.role.operator": "運営スタッフ",
        "admin.permission.products": "マーケットプレイス商品を管理できます",
        "admin.permission.orders": "顧客注文と配送を管理できます",
        "admin.permission.reports": "レポート（現在利用不可）",
        "admin.permission.suppliers": "仕入先CRM情報を管理できます",
        "admin.permission.productsShort": "商品",
        "admin.permission.ordersShort": "注文・配送",
        "admin.permission.suppliersShort": "仕入先CRM",
        "auth.loginTitle": "アカウントにログイン",
        "auth.signupTitle": "アカウントを作成",
        "auth.email": "メールアドレス",
        "auth.emailPlaceholder": "name@example.com",
        "auth.password": "パスワード",
        "auth.passwordPlaceholder": "パスワードを入力",
        "auth.passwordMinPlaceholder": "8文字以上",
        "auth.confirmPassword": "パスワードの確認",
        "auth.confirmPlaceholder": "パスワードを再入力",
        "auth.fullName": "氏名",
        "auth.namePlaceholder": "氏名を入力",
        "auth.loginButton": "ログイン",
        "auth.signupButton": "登録",
        "auth.noAccount": "アカウントをお持ちでない場合：",
        "auth.signupLink": "新規登録",
        "auth.haveAccount": "すでにアカウントをお持ちの場合：",
        "auth.loginLink": "ログイン",
        "assessment.formTitle": "今回の提出情報",
        "assessment.formIntro": "提出する健康・生活習慣の情報を入力してください。ファイルのアップロードには対応していません。",
        "assessment.detailedAnalysis": "詳細分析",
        "assessment.basicInfo": "基本情報（任意）",
        "assessment.basicInfoIntro": "今回の提出に関係する情報のみ入力してください。",
        "assessment.age": "年齢",
        "assessment.height": "身長（cm）",
        "assessment.weight": "体重（kg）",
        "assessment.medicalBackground": "健康に関する背景情報（任意）",
        "assessment.medicalIntro": "運営担当者に確認してほしい情報のみ入力してください。",
        "assessment.conditions": "現在の健康状態・既往症",
        "assessment.surgery": "過去の手術・入院治療",
        "assessment.allergies": "アレルギー・過敏症",
        "assessment.medicines": "現在使用している医薬品・サプリメント",
        "assessment.nutritionLog": "毎日の食事記録",
        "assessment.breakfast": "朝食（時間・食品）",
        "assessment.lunch": "昼食（時間・食品）",
        "assessment.dinner": "夕食（時間・食品）",
        "assessment.sleepTime": "就寝・起床時刻",
        "assessment.exercise": "運動・身体活動",
        "assessment.stress": "ストレス、仕事、日常生活",
        "assessment.measurements": "測定値（任意）",
        "assessment.measurementsIntro": "最近の測定値があれば、単位と日付を含めて入力してください。",
        "assessment.results": "血圧、心拍数、体温、血糖値、その他の結果",
        "assessment.goals": "健康上の目標（任意）",
        "assessment.goalsQuestion": "何を改善したい、または理解したいですか？",
        "assessment.consentTitle": "提出と同意",
        "assessment.consentProcess": "回答は HTTPS で API に送信され、メモリ上で認証済みの運営担当者用管理ブラウザーに中継されます。管理ブラウザーはローカルにダウンロードする前に AES-256-GCM でファイルを暗号化します。API は平文を一時的に処理しますが、ウェブサイトに健康履歴データベースや永続キューは作成されません。担当者はオンラインで、ファイルが保存されたことを確認する必要があります。",
        "assessment.privacyBefore": "提出前にプライバシーポリシーを読み、情報の取り扱いと保存について確認してください。",
        "assessment.agree": "入力した健康情報を Health Management の運営担当者に送信して確認を受け、暗号化ファイルとして担当者のコンピューターにダウンロードすることに同意します。",
        "assessment.summaryTitle": "健康生活サマリー",
        "assessment.summaryDisclaimer": "入力内容に基づいて作成されたもので、医学的診断ではありません。",
        "assessment.oneoffTitle": "単発の健康情報提出",
        "assessment.oneoffIntro": "健康・生活習慣の情報を提出し、一般的なウェルネス情報を一度受け取ることができます。健康履歴プロフィールの作成は不要です。",
        "assessment.noHistory": "詳細な回答は今回の依頼にのみ使用され、ウェブサイトのデータベースに健康履歴として保存されません。医学的診断ではありません。",
        "assessment.submitGeneral": "一般的なウェルネスサマリーを依頼する",
        "assessment.memberTitle": "健康情報の確認",
        "assessment.memberIntro": "症状、食事、睡眠の情報に基づく、より詳しい単発のウェルネスサマリーを受け取れます。医学的評価や診断ではありません。",
        "assessment.submitMember": "会員向けウェルネスサマリーを依頼する",
        "assessment.vipUpsell": "VIP向けの単発ウェルネスサマリーをご希望ですか？",
        "assessment.vipUpgrade": "アップグレード — $100",
        "assessment.vipTitle": "健康情報の確認",
        "assessment.vipIntro": "生活習慣の背景を含む入力情報に基づき、より詳しい単発のウェルネスサマリーを作成します。医療リスクの予測や診断は行いません。",
        "assessment.submitVip": "拡張ウェルネスサマリーを依頼する",
        "education.nav.publicHealth": "公衆衛生と予防",
        "education.nav.biology": "人体生物学と生理学",
        "education.nav.diseases": "疾患と病態生理学",
        "education.nav.diagnostics": "診断とバイオマーカー",
        "education.nav.performance": "人間のパフォーマンスとライフスタイル",
        "education.nav.technology": "健康テクノロジーとシステム",
        "education.nav.research": "科学研究とエビデンス",
        "education.publicHealth.title": "公衆衛生と予防の枠組み",

        "education.oral.title": "口腔ヘルスケア",

        "education.detox.title": "身体のしくみ",

        "education.foundation.eyebrow": "学習方法",
        "education.foundation.title": "つながりのある健康フレームワーク",
        "education.foundation.body": "科学を学び、仕組みを理解し、実践的な管理方法を適用し、結果を振り返ります。人体生物学と睡眠・回復は、6つの学習領域すべてに組み込まれています。",
    },

        // About page
        "about.eyebrow": "Health Managementについて",
        "about.heroTitle": "健康への反応は人それぞれ。より良い理解は、より良い情報から始まります。",
        "about.heroIntro": "Health Managementは、ヘルスサービス、関連商品、実践的な教育を一つにまとめています。日常の健康情報を体系的な分析とガイダンスにつなげる一方、身体の反応には個人差があることを大切にしています。",
        "about.philosophyTitle": "私たちの理念",
        "about.philosophyBody": "同じ食品、活動、日常習慣でも、人によって影響は異なる場合があります。健康は栄養、睡眠、運動、環境、個人の生理的特徴など、多くの相互作用する要因に左右されます。単一の数値や要因だけでなく、全体像から健康を理解することを目指します。",
        "about.step1": "さまざまな情報",
        "about.step2": "個人ごとの反応",
        "about.step3": "より良い健康判断",
        "about.systemTitle": "統合的なアプローチ",
        "about.systemBody": "私たちの健康管理フレームワークは、本人の観察、生活習慣の情報、関連する測定値を組み合わせます。情報を整理して確認することで、状況をより明確に理解し、次の行動を検討する助けとします。",
        "about.systemCard1Title": "健康情報",
        "about.systemCard1Body": "関連する症状、日々の習慣、本人の観察、利用可能な測定値。",
        "about.systemCard2Title": "体系的な分析",
        "about.systemCard2Body": "情報を整理し、一般的な関連性を説明し、さらに確認が必要なテーマを見つけます。",
        "about.systemCard3Title": "実践的なガイダンス",
        "about.systemCard3Body": "一般的な教育情報を提供し、適切な次のステップを検討する助けとします。",
        "about.systemNote": "ホームページのモニタリング・分析図は、より広いプラットフォーム構想を示しています。ウェアラブル機器による継続的なモニタリングや自動画像分析など、一部の機能は構想段階または将来の可能性であり、現在提供中のサービスを示すものではありません。",
        "about.businessTitle": "提供するサービス",
        "about.businessIntro": "Health Servicesが主な事業であり、MarketplaceとEducation Hubがそれを支える事業です。",
        "about.serviceTitle": "ヘルスサービス",
        "about.serviceBody": "主な事業です。現在は、範囲とプライバシー上の境界を明確にした、単発の健康情報・ウェルネス教育レビューを提供しています。",
        "about.serviceLink": "ヘルスサービスを見る",
        "about.marketTitle": "マーケットプレイス",
        "about.marketBody": "健康関連の商品を取り扱う補助的なサービスです。商品の購入は任意で、健康情報サービスとは別です。",
        "about.marketLink": "マーケットプレイスを見る",
        "about.educationTitle": "教育ハブ",
        "about.educationBody": "デジタルPDF、動画、体系的な学習教材など、実践的な健康・科学学習リソースを提供する補助的なサービスです。",
        "about.educationLink": "教育ハブを見る",
        "about.methodTitle": "コンテンツの開発方法",
        "about.method1Title": "調査とレビュー",
        "about.method1Body": "科学的な情報源と体系的な調査を用いて内容を作成し、明確さ、正確さ、適切な範囲について人が確認します。",
        "about.method2Title": "実用的な伝え方",
        "about.method2Body": "情報をわかりやすい説明、ビジュアル資料、対象者に合わせた学習形式に整理します。",
        "about.boundariesTitle": "サービスの重要な範囲",
        "about.boundariesBody": "本ウェブサイトのコンテンツと現在提供中の情報サービスは、一般的な健康・教育情報です。医療相談、診断、治療、緊急医療の代わりにはなりません。臨床上の判断は、適切な資格を持つ医療専門家にご相談ください。",

    ko: {
                        "assessment.keywordPrompt": "키워드 안전 안내(의료 위험 평가가 아닙니다)",
        "assessment.privacyNotePrefix": "제출하기 전에",
        "assessment.privacyPolicyLink": "개인정보 처리방침",
        "assessment.privacyNoteSuffix": "을 읽고 정보의 처리 및 보관 방법을 확인해 주세요.",
        "assessment.consentStatement": "이번 개인 맞춤형 웰니스 정보 검토를 위해 Health Management가 제가 입력한 건강 정보를 수집·사용하고 권한이 있는 운영자에게 공개하는 데 명시적으로 동의합니다. 개인정보 처리방침을 읽었습니다.",
        "account.note": "계정은 로그인 및 주문 관련 기능에 사용됩니다. 건강 정보는 일회성 요청마다 별도로 제출되며 웹사이트 계정에 건강 이력으로 저장되지 않습니다.",
                "brand.name": "Health Management",
        "nav.home": "홈",
        "a11y.skipToMain": "본문으로 건너뛰기",
        "a11y.changeLanguage": "언어 변경",
        "nav.assessment": "건강 평가",
        "nav.marketplace": "마켓플레이스",
        "nav.education": "교육",
        "nav.fitnessOverview": "피트니스 개요",
        "nav.fitness": "피트니스",
        "nav.strength": "근력",
        "nav.control": "동작 조절",
        "nav.power": "파워(순발력)",
        "nav.contact": "문의하기",
        "nav.login": "로그인",
        "nav.account": "계정",
        "nav.myAssessments": "내 평가",
        "nav.myOrders": "내 주문",
        "nav.admin": "관리자 대시보드",
        "nav.myAccount": "내 계정",
        "account.dashboard.eyebrow": "계정 개요",
        "account.dashboard.title": "내 계정",
        "account.dashboard.intro": "회원 플랜, Education 이용 권한 및 최근 주문을 한곳에서 확인하세요.",
        "account.dashboard.refresh": "새로고침",
        "account.dashboard.loading": "계정 정보를 불러오는 중…",
        "account.dashboard.profileKicker": "개인 정보",
        "account.dashboard.profile": "프로필",
        "account.dashboard.name": "이름",
        "account.dashboard.email": "이메일",
        "account.dashboard.plan": "계정 플랜",
        "account.dashboard.learningKicker": "학습 이용 권한",
        "account.dashboard.education": "Education 멤버십",
        "account.dashboard.manageEducation": "Education 멤버십 관리",
        "account.dashboard.ordersKicker": "구매 내역",
        "account.dashboard.orders": "내 주문",
        "account.dashboard.ordersIntro": "결제 및 배송 진행 상황을 확인하세요.",
        "account.dashboard.shop": "마켓플레이스 방문",
        "account.dashboard.loadingOrders": "주문을 불러오는 중…",
        "account.dashboard.loaded": "계정 정보가 업데이트되었습니다.",
        "account.dashboard.partialError": "일부 정보를 불러오지 못했습니다. 새로고침해 주세요.",
        "account.dashboard.sessionExpired": "세션이 만료되었습니다. 다시 로그인해 주세요.",
        "account.dashboard.planFree": "무료",
        "account.dashboard.planMember": "회원",
        "account.dashboard.planVip": "VIP",
        "account.dashboard.educationActive": "활성",
        "account.dashboard.educationCancel": "현재 결제 기간이 끝날 때까지 활성 상태입니다",
        "account.dashboard.educationReview": "결제 검토가 필요합니다",
        "account.dashboard.educationPastDue": "결제 정보를 확인해 주세요",
        "account.dashboard.educationInactive": "활성 Education 구독이 없습니다",
        "account.dashboard.periodEnd": "현재 기간 종료일",
        "account.dashboard.ordersEmpty": "아직 주문 내역이 없습니다.",
        "account.dashboard.ordersUnavailable": "주문 내역을 일시적으로 불러올 수 없습니다.",
        "account.dashboard.order": "주문",
        "account.dashboard.items": "상품",
        "account.dashboard.payment": "결제",
        "account.dashboard.delivery": "배송",
        "account.dashboard.tracking": "배송 추적",
        "account.dashboard.itemFallback": "상품",
        "account.dashboard.orderDate": "주문일",
        "account.dashboard.statusPaid": "결제 완료",
        "account.dashboard.statusPending": "처리 중",
        "account.dashboard.statusCanceled": "취소됨",
        "account.dashboard.statusFailed": "결제 실패",
        "account.dashboard.statusRefunded": "환불됨",
        "account.dashboard.statusPreparing": "준비 중",
        "account.dashboard.statusShipped": "배송됨",
        "account.dashboard.statusDelivered": "배달 완료",































































































        "fitness.contactCta": "더 알아보려면 문의하세요",
        "legal.disclaimer.title": "면책조항",
        "legal.disclaimer.p1": "본 플랫폼은 일반적인 건강 및 웰니스 정보만을 제공합니다.",
        "legal.disclaimer.p2": "당사는 의료 조언, 진단 또는 치료를 제공하지 않습니다.",
        "legal.disclaimer.p3": "제공되는 정보는 전문적인 의료 조언, 진단 또는 치료를 대체할 수 없습니다.",
        "legal.disclaimer.p4": "의학적 문제에 대해서는 반드시 자격을 갖춘 의료 제공자의 조언을 구하시기 바랍니다.",
        "legal.disclaimer.p5": "건강 문제가 우려되면 자격을 갖춘 의료 전문가와 상담하세요. 호주에서 응급 상황이면 000에 전화하세요. 이 웹사이트를 이용하느라 긴급 진료를 미루지 마세요.",
        "legal.privacy.title": "개인정보처리방침",
        "legal.privacy.updated": "최종 업데이트: 2026년",
        "legal.privacy.intro": "본 개인정보처리방침은 귀하가 본 플랫폼을 이용할 때 당사가 귀하의 정보를 어떻게 수집, 사용, 보호하는지 설명합니다.",
        "legal.privacy.collectTitle": "수집하는 정보",
        "legal.privacy.collectBody": "당사는 이름, 이메일 주소, 그리고 평가 서비스 이용 시 자발적으로 제공하는 건강 관련 정보를 포함한 개인정보를 수집할 수 있습니다.",
        "legal.privacy.useTitle": "정보 이용 방법",
        "legal.privacy.useIntro": "귀하의 정보는 다음 목적으로 사용됩니다:",
        "legal.privacy.useLi1": "맞춤형 건강 및 웰니스 인사이트 제공",
        "legal.privacy.useLi2": "안전한 결제 처리",
        "legal.privacy.useLi3": "서비스 및 사용자 경험 개선",
        "legal.privacy.paymentTitle": "결제 처리",
        "legal.privacy.paymentBody": "모든 결제는 Stripe를 통해 안전하게 처리됩니다. 당사는 귀하의 결제 정보를 저장하지 않습니다.",
                "legal.privacy.providersTitle": "서비스 제공업체 및 데이터 위치",
        "legal.privacy.providersBody": "웹사이트는 공개 파일 제공에 GitHub Pages, API 호스팅에 Render, 계정 및 상거래 데이터에 Supabase, 결제 처리에 Stripe, 문의 양식 전달에 Web3Forms를 사용합니다. 서비스 위치와 설정에 따라 기술 또는 계정 정보가 호주 외부에서 처리될 수 있습니다. 건강 설문 답변은 병력 기록으로 웹사이트 계정 또는 상거래 데이터베이스에 저장되지 않습니다. 각 서비스 제공업체가 처리하는 정보에는 해당 업체의 개인정보 처리 조건도 적용됩니다.",
        "legal.privacy.retentionTitle": "데이터 보관",
        "legal.privacy.retentionBody": "계정, 주문, 결제 상태 및 거래 기록은 서비스 운영과 회계, 세금, 보안, 분쟁 해결 및 법적 의무를 이행하는 데 합리적으로 필요한 기간 동안 보관될 수 있습니다. 건강 설문 내용은 백엔드 중계 과정에서 일시적으로 처리되며 수신 확인 후 운영자가 암호화된 로컬 파일로 다운로드할 수 있습니다. 로컬 파일과 복호화된 사본의 보관 및 삭제는 운영자가 책임집니다. 기술 로그에는 제한된 메타데이터가 포함될 수 있으며 서비스 제공업체의 보관 설정이 적용됩니다.",
        "legal.privacy.sharingTitle": "데이터 공유",
        "legal.privacy.sharingBody": "당사는 귀하의 개인 데이터를 판매하거나 임대하지 않습니다. 플랫폼 운영에 필요한 신뢰할 수 있는 제3자 서비스와 제한된 데이터를 공유할 수 있습니다.",
        "legal.privacy.securityTitle": "데이터 보안",
        "legal.privacy.securityBody": "당사는 귀하의 정보를 보호하기 위해 합리적인 조치를 취하지만 절대적인 보안을 보장할 수는 없습니다.",
        "legal.privacy.rightsTitle": "귀하의 권리",
        "legal.privacy.rightsBody": "귀하는 당사에 연락하여 개인 데이터에 대한 접근, 수정 또는 삭제를 요청할 수 있습니다.",
        "legal.privacy.contactTitle": "문의하기",
        "legal.privacy.contactBody": "문의사항이 있으시면 아래로 연락해 주세요:",
        "legal.terms.title": "이용약관",
        "legal.terms.updated": "최종 업데이트: 2026년",
        "legal.terms.intro": "본 플랫폼에 접속하거나 이용함으로써 귀하는 다음 약관에 동의하게 됩니다:",
        "legal.terms.useTitle": "서비스 이용",
        "legal.terms.useBody": "귀하는 본 플랫폼을 합법적인 목적으로만 이용하고 정확한 정보를 제공하는 데 동의합니다.",
        "legal.terms.paymentsTitle": "결제",
        "legal.terms.paymentsBody": "모든 결제는 Stripe를 통해 처리되며 가격은 결제 전에 표시됩니다. 본 약관은 호주 소비자법에 따라 법적으로 제외할 수 없는 소비자 보장, 권리 또는 구제수단을 배제하거나 제한하거나 변경하지 않습니다. 법률상 필요한 환불 또는 기타 구제수단을 제공합니다.",
        "legal.terms.assessmentTitle": "평가 서비스",
        "legal.terms.assessmentBody": "일회성 정보 서비스는 일반 웰니스 교육 정보만 제공합니다. 의료 평가, 진단, 치료 계획 또는 임상 분류 서비스가 아닙니다. 제출하려면 동의가 필요하며 운영자의 수신 화면이 온라인 상태여야 합니다. 수신할 수 없는 경우 제출은 접수되지 않습니다.",
        "legal.terms.productsTitle": "제품",
        "legal.terms.productsBody": "당사는 마켓플레이스를 통해 웰니스 관련 제품을 제공합니다. 제품 설명은 정보 제공 목적으로만 제공되며 의료 조언으로 간주되어서는 안 됩니다.",
        "legal.terms.liabilityTitle": "책임 제한",
        "legal.terms.liabilityBody": "당사는 본 플랫폼이 제공하는 정보를 기반으로 내려진 어떠한 결정에 대해서도 책임을 지지 않습니다.",
        "legal.terms.changesTitle": "변경사항",
        "legal.terms.changesBody": "당사는 언제든지 본 약관을 업데이트하거나 수정할 권리를 보유합니다.",
        "contact.heading": "문의하기",
        "contact.subtitle": "웹사이트, 일반 건강 정보 또는 마켓플레이스 문의",
        "contact.getInTouch": "연락처",
        "contact.intro": "Health Management는 영양, 수면, 움직임과 일상 건강에 관한 실용적인 교육 정보를 제공합니다. 정보를 제출하면 일회성 일반 웰니스 요약을 받을 수 있습니다. 의료 진단이나 치료 서비스는 제공하지 않습니다.",
        "contact.emailLabel": "이메일",
        "contact.locationLabel": "위치",
        "contact.location": "호주 시드니",
        "contact.focusLabel": "주요 서비스",
        "contact.focus1": "일회성 일반 건강 정보",
        "contact.focus2": "영양·수면·생활습관 교육",
        "contact.focus3": "실용적인 영양 정보",
        "contact.focus4": "일상 건강 습관",
        "contact.focus5": "근력·움직임·피트니스",
        "contact.focus6": "일반 건강 교육",
                "contact.privacyNote": "개인정보 보호를 위해 이 문의 양식에 상세한 건강 정보, 의료 기록 또는 비밀번호를 입력하지 마세요.",
        "contact.sendMessage": "메시지 보내기",
        "contact.nameLabel": "이름",
        "contact.namePlaceholder": "이름을 입력하세요",
        "contact.emailFieldLabel": "이메일",
        "contact.emailPlaceholder": "이메일 주소를 입력하세요",
        "contact.subjectLabel": "제목",
        "contact.subjectPlaceholder": "메시지 제목",
        "contact.messageLabel": "메시지",
        "contact.submit": "메시지 보내기",
        "marketplace.title": "마켓플레이스",
        "marketplace.subtitle": "일반 웰니스 제품을 둘러보세요 — 모든 구매는 완전히 선택 사항이며 건강 평가와 무관합니다.",
        "marketplace.categoryAll": "전체 상품",
        "marketplace.savedOnly": "저장한 상품만 보기",
        "marketplace.searchLabel": "상품 검색",
        "marketplace.searchPlaceholder": "상품 검색",
        "marketplace.categoryHeartHealth": "심장 건강",
        "marketplace.categoryBrainHealth": "두뇌 건강",
        "marketplace.categoryDigestiveHealth": "소화 건강",
        "marketplace.categoryImmuneHealth": "면역 건강",
        "marketplace.categorySleep": "수면",
        "marketplace.categoryEnergy": "에너지",
        "marketplace.categoryBoneJoint": "뼈 및 관절",
        "marketplace.categoryWeightManagement": "체중 관리",
        "marketplace.categoryHealthyFoods": "건강식품",
        "marketplace.addToCart": "장바구니에 담기",
        "nav.logout": "로그아웃",

        "footer.copyright": "© 2026 Health Management. 모든 권리 보유.",
        "footer.privacy": "개인정보처리방침",
        "footer.terms": "이용약관",
        "footer.disclaimer": "면책조항",

        "hero.tag": "일회성 건강 정보 및 웰니스 교육",
        "hero.title.line1": "건강은 하나의 시스템입니다.",
        "hero.title.line2": "일상 습관에서 시작하세요.",
        "hero.subtitle": "영양, 수면, 움직임과 일상 환경이 어떻게 서로 연결되는지 알아보세요. 정보를 제출하면 일회성 일반 웰니스 요약과 실용적인 교육 정보를 받을 수 있습니다.",
        "hero.cta": "일회성 정보 제출 시작",
        "hero.feature1.title": "일회성 제출",
        "hero.feature1.desc": "웹사이트에 지속적인 건강 이력을 만들지 않습니다",
        "hero.feature2.title": "규칙 기반 요약",
        "hero.feature2.desc": "AI 진단을 제공하지 않습니다",
        "hero.feature3.title": "실용적인 건강 교육",
        "hero.feature3.desc": "영양 · 움직임 · 회복",

        "process.heading": "일회성 건강 정보 제출 절차",
                "process.step1.title": "공유할 정보 선택",
        "process.step1.body": "이번 요청과 관련된 건강 및 생활습관 정보만 입력하세요. 제출 전에 안내를 읽고 동의하세요.",
        "process.step2.title": "일회성 전송",
        "process.step2.body": "정보는 메모리 중계를 통해 연결된 운영자 브라우저로 전달됩니다. 수신기가 오프라인이면 제출이 접수되지 않으며 대기열에도 저장되지 않습니다.",
        "process.step3.title": "로컬로 다운로드",
        "process.step3.body": "운영자는 암호화된 파일을 로컬 컴퓨터로 다운로드합니다. 웹사이트는 답변을 지속적인 건강 이력으로 저장하지 않습니다.",
        "process.step4.title": "일반 정보 받기",
        "process.step4.body": "응답은 교육 목적의 일반적인 규칙 기반 웰니스 정보입니다. 진단, 치료 또는 임상 분류가 아닙니다.",
        "process.note": "중요: 의료 문제가 있으면 자격을 갖춘 의료 전문가와 상담하세요. 호주에서 응급 상황이면 000에 전화하세요.",
        "journey.heading": "필요한 정보부터 시작하세요",
        "journey.card1.badge": "게스트",
        "journey.card1.title": "일반 건강 정보 요약",
        "journey.card1.desc": "이번 제출 정보에 기반한 일반적인 요약입니다.",
        "journey.card1.li1": "정보 정리",
        "journey.card1.li2": "일회성 피드백",
        "journey.card1.li3": "일반 건강 교육",
        "journey.card1.cta": "현재 서비스 알아보기",

        "journey.card2.badge": "멤버",
        "journey.card2.title": "일회성 건강 정보 검토",
        "journey.card2.desc": "이번에 제출한 건강 및 생활습관 정보를 구조화한 요약입니다.",
        "journey.card2.li1": "생활습관 정보",
        "journey.card2.li2": "식사 및 수면 배경",
        "journey.card2.li3": "일반 건강 정보",
        "journey.card2.cta": "일회성 — US$200",

        "journey.card3.badge": "VIP",
        "journey.card3.title": "확장된 생활습관 요약",
        "journey.card3.desc": "제출한 정보를 더 자세히 정리하고 일반 교육 정보를 제공합니다.",
        "journey.card3.li1": "생활습관 배경",
        "journey.card3.li2": "영양 교육",
        "journey.card3.li3": "운동 교육",
        "journey.card3.li4": "구조화된 요약",
        "journey.card3.li5": "일반 건강 정보",
        "journey.card3.cta": "업그레이드 — US$100",
        // Text labels and accessible descriptions inside SVG illustrations.
        "art.home.title": "통합적인 인간 건강의 모습",
        "art.home.desc": "중앙의 인물은 영양, 수면, 움직임 및 환경과 연결되어 있으며, 네트워크는 서로 상호작용하는 신체 시스템을 나타냅니다.",
        "art.home.tag": "인간 건강 · 연결된 시스템",
        "art.home.nutrition.title": "영양",
        "art.home.nutrition.subtitle": "몸에 들어오는 것",
        "art.home.nutrition.note": "음식 · 영양소 · 수분",
        "art.home.sleep.title": "수면",
        "art.home.sleep.subtitle": "회복하는 시간",
        "art.home.sleep.note": "휴식 · 리듬 · 회복",
        "art.home.movement.title": "움직임",
        "art.home.movement.subtitle": "몸을 움직이는 방식",
        "art.home.movement.note": "근력 · 가동성 · 활동",
        "art.home.environment.title": "환경",
        "art.home.environment.subtitle": "우리가 생활하는 곳",
        "art.home.environment.note": "공기 · 온도 · 일상 환경",
        "art.home.response": "통합된 반응",
        "art.market.title": "일상에 필요한 균형 잡힌 식품",
        "art.market.desc": "곡물, 다채로운 채소, 콩류, 씨앗 및 잎채소를 담아 실용적인 식품 선택을 보여주는 그릇입니다.",
        "art.market.tag": "자연 식품 · 실용적인 선택",











        "education.title": "교육",
        "education.index.title": "교육 콘텐츠 색인",
        "education.index.searchLabel": "섹션 제목 검색",
        "education.index.searchPlaceholder": "주제 입력",
        "education.index.navLabel": "교육 섹션 색인",
        "education.index.noResults": "일치하는 섹션이 없습니다.",
        "education.progress.summary": "읽은 섹션",
        "education.progress.markRead": "읽음으로 표시",
        "education.progress.progressLabel": "교육 콘텐츠 읽기 진행률",

        "education.card1.title": "인체 시스템 이해하기",
        "education.card1.body": "건강, 신체 시스템, 움직임, 회복 및 일상 습관의 기초를 배웁니다.",
        "education.next": "피트니스로 이동",
        "education.card2.title": "지식을 실천으로 연결하기",
        "education.card2.body": "명확한 원칙을 바탕으로 점진적이고 지속 가능한 훈련을 선택합니다.",










        "education.fitness.title": "피트니스",

        "education.nutrition.title": "영양학",

        "education.biology.title": "인체 생물학",
        "education.biology.body": "세포, 기관, 인체를 조절하는 여러 시스템을 살펴봅니다.",
        "education.foodSafety.title": "식품 안전",

        "education.recovery.title": "수면 및 회복",
        "education.recovery.body": "수면, 회복, 인체의 일상적인 조절 과정을 이해합니다.",
        "education.systems.title": "건강 시스템",
        "education.systems.body": "피드백, 조절 및 일상 습관을 통해 신체 시스템의 연결을 이해합니다.",
        "admin.title": "관리자 대시보드",
        "admin.accessDenied": "이 페이지에 접근할 권한이 없습니다.",
        "admin.home": "홈으로 돌아가기",
        "admin.tab.products": "상품",
        "admin.tab.categories": "카테고리",
        "admin.tab.suppliers": "공급업체",
        "admin.tab.purchaseOrders": "구매 주문",
        "admin.tab.orders": "고객 주문",
        "admin.tab.operators": "운영 담당자",
        "admin.tab.operations": "운영 개요",
        "admin.operations.ordersTitle": "주문 운영",
        "admin.operations.ordersIntro": "이 화면에는 주문 집계 수치만 표시됩니다. 고객 상세 정보는 기존 주문 탭에서 확인할 수 있습니다.",
        "admin.operations.totalOrders": "전체 주문",
        "admin.operations.pendingPayment": "결제 대기",
        "admin.operations.paidOrders": "결제 완료",
        "admin.operations.awaitingDispatch": "발송 대기",
        "admin.operations.shippedOrders": "발송됨",
        "admin.operations.deliveredOrders": "배송 완료",
        "admin.operations.ordersLoading": "주문 요약을 불러오는 중…",
        "admin.operations.ordersUpdated": "주문 요약이 업데이트되었습니다.",
        "admin.operations.ordersError": "주문 요약을 불러오지 못했습니다.",
        "admin.operations.appEnvironment": "애플리케이션 환경",
        "admin.operations.productionMode": "프로덕션",
        "admin.operations.nonProductionMode": "비프로덕션",
        "admin.operations.servicesTitle": "서비스 구성",
        "admin.operations.servicesIntro": "구성 상태 표시는 외부 서비스의 실시간 거래 테스트를 의미하지 않습니다.",
        "admin.operations.apiDatabase": "API 및 데이터베이스",
        "admin.operations.stripe": "Stripe 자격 증명",
        "admin.operations.stripeWebhook": "Stripe 웹훅 비밀 키",
        "admin.operations.email": "이메일 구성",
        "admin.operations.rateLimit": "공유 요청 제한",
        "admin.operations.servicesLoading": "서비스 구성을 확인하는 중…",
        "admin.operations.servicesUpdated": "구성 상태를 확인했습니다.",
        "admin.operations.refresh": "상태 새로고침",
        "admin.operations.lastChecked": "마지막 확인:",
        "admin.operations.servicesPartial": "일부 서비스 확인을 완료하지 못했습니다.",
        "admin.operations.servicesError": "서비스 구성을 확인할 수 없습니다.",
        "admin.operations.checking": "확인 중…",
        "admin.operations.configured": "구성됨",
        "admin.operations.notConfigured": "구성되지 않음",
        "admin.operations.unavailable": "확인할 수 없음",
        "admin.operations.enquiriesTitle": "문의",
        "admin.operations.enquiriesBody": "문의 양식 메시지는 설정된 제출용 받은 편지함으로 전송됩니다. 웹사이트는 문의 내용이나 문의 기록을 저장하지 않습니다.",
        "admin.operations.enquiriesNote": "새 메시지는 이메일 받은 편지함에서 확인하세요. 문의 내용을 건강 평가 기록에 추가하지 마세요.",
        "admin.operator.addTitle": "운영 담당자 추가",
        "admin.operator.help": "직원 계정을 만들고 일상 업무에 필요한 권한만 부여하세요. 권한은 나중에 변경할 수 있습니다.",
        "admin.operator.firstName": "이름",
        "admin.operator.lastName": "성",
        "admin.operator.email": "이메일",
        "admin.operator.temporaryPassword": "임시 비밀번호",
        "admin.operator.addButton": "운영 담당자 추가",
        "admin.operator.searchLabel": "운영 담당자 찾기",
        "admin.operator.searchPlaceholder": "이름 또는 이메일로 검색",
        "admin.operator.name": "이름",
        "admin.operator.role": "역할",
        "admin.operator.permissions": "권한",
        "admin.operator.none": "등록된 운영 담당자가 없습니다.",
        "admin.operator.matches": "검색 결과",
        "admin.operator.saving": "권한 변경사항 저장 중…",
        "admin.operator.saved": "권한이 저장되었습니다.",
        "admin.operator.saveFailed": "권한을 저장하지 못했습니다. 변경사항을 되돌렸습니다.",
        "admin.operator.removeConfirm": "이 운영 담당자의 관리자 접근 권한을 삭제하시겠습니까?",
        "admin.operator.removed": "운영 담당자의 관리자 접근 권한이 삭제되었습니다.",
        "admin.operator.creating": "운영 담당자 생성 중…",
        "admin.operator.created": "운영 담당자 계정이 생성되었습니다.",
        "admin.operator.you": "(본인)",
        "admin.operator.fullAccess": "전체 권한",
        "admin.operator.remove": "삭제",
        "admin.role.signedIn": "로그인 사용자:",
        "admin.role.super": "최고 관리자",
        "admin.role.operator": "운영 담당자",
        "admin.permission.products": "마켓플레이스 상품 관리 가능",
        "admin.permission.orders": "고객 주문 및 배송 관리 가능",
        "admin.permission.reports": "보고서(현재 사용 불가)",
        "admin.permission.suppliers": "공급업체 CRM 기록 관리 가능",
        "admin.permission.productsShort": "상품",
        "admin.permission.ordersShort": "주문 및 배송",
        "admin.permission.suppliersShort": "공급업체 CRM",
        "auth.loginTitle": "계정 로그인",
        "auth.signupTitle": "계정 만들기",
        "auth.email": "이메일 주소",
        "auth.emailPlaceholder": "name@example.com",
        "auth.password": "비밀번호",
        "auth.passwordPlaceholder": "비밀번호 입력",
        "auth.passwordMinPlaceholder": "8자 이상",
        "auth.confirmPassword": "비밀번호 확인",
        "auth.confirmPlaceholder": "비밀번호 다시 입력",
        "auth.fullName": "이름",
        "auth.namePlaceholder": "이름 입력",
        "auth.loginButton": "로그인",
        "auth.signupButton": "가입하기",
        "auth.noAccount": "계정이 없으신가요?",
        "auth.signupLink": "가입하기",
        "auth.haveAccount": "이미 계정이 있으신가요?",
        "auth.loginLink": "로그인",
        "assessment.formTitle": "이번 제출 정보",
        "assessment.formIntro": "제출하려는 건강 및 생활습관 정보를 입력하세요. 파일 업로드는 지원하지 않습니다.",
        "assessment.detailedAnalysis": "상세 분석",
        "assessment.basicInfo": "기본 정보(선택 사항)",
        "assessment.basicInfoIntro": "이번 제출과 관련된 정보만 입력하세요.",
        "assessment.age": "나이",
        "assessment.height": "키(cm)",
        "assessment.weight": "체중(kg)",
        "assessment.medicalBackground": "건강 관련 배경(선택 사항)",
        "assessment.medicalIntro": "운영 담당자가 검토하기를 원하는 정보만 입력하세요.",
        "assessment.conditions": "기존 건강 상태",
        "assessment.surgery": "이전 수술 또는 입원 치료",
        "assessment.allergies": "알레르기 및 민감성",
        "assessment.medicines": "현재 복용 중인 의약품 및 보충제",
        "assessment.nutritionLog": "일일 식사 기록",
        "assessment.breakfast": "아침 식사(시간/음식)",
        "assessment.lunch": "점심 식사(시간/음식)",
        "assessment.dinner": "저녁 식사(시간/음식)",
        "assessment.sleepTime": "취침 및 기상 시간",
        "assessment.exercise": "운동 및 신체 활동",
        "assessment.stress": "스트레스, 업무 및 일상생활",
        "assessment.measurements": "측정값(선택 사항)",
        "assessment.measurementsIntro": "최근 측정값이 있다면 단위와 날짜를 포함해 입력하세요.",
        "assessment.results": "혈압, 심박수, 체온, 혈당 또는 기타 결과",
        "assessment.goals": "건강 목표(선택 사항)",
        "assessment.goalsQuestion": "무엇을 개선하거나 이해하고 싶으신가요?",
        "assessment.consentTitle": "제출 및 동의",
        "assessment.consentProcess": "답변은 HTTPS를 통해 API로 전송되고 메모리에서 인증된 운영자 관리자 브라우저로 중계됩니다. 관리자 브라우저는 로컬 다운로드 전에 AES-256-GCM으로 파일을 암호화합니다. API는 평문을 일시적으로 처리하지만 웹사이트에 건강 기록 데이터베이스나 영구 대기열을 만들지 않습니다. 운영자는 온라인 상태여야 하며 파일이 저장되었는지 확인해야 합니다.",
        "assessment.privacyBefore": "제출하기 전에 개인정보 처리 및 보관 방법을 설명하는 개인정보 처리방침을 읽어 주세요.",
        "assessment.agree": "입력한 건강 정보를 Health Management 운영 담당자에게 보내 검토받고 암호화 파일로 담당자의 컴퓨터에 다운로드하는 데 동의합니다.",
        "assessment.summaryTitle": "건강 및 웰니스 요약",
        "assessment.summaryDisclaimer": "입력하신 내용에 근거한 요약이며 의학적 진단이 아닙니다.",
        "assessment.oneoffTitle": "일회성 건강 정보 제출",
        "assessment.oneoffIntro": "건강 및 생활습관 정보를 제출하고 일반적인 웰니스 응답을 한 번 받아보세요. 건강 이력 프로필을 만들 필요가 없습니다.",
        "assessment.noHistory": "상세 답변은 이번 요청에만 처리되며 웹사이트 데이터베이스에 건강 이력으로 저장되지 않습니다. 의학적 진단이 아닙니다.",
        "assessment.submitGeneral": "일반 웰니스 요약 제출",
        "assessment.memberTitle": "건강 평가",
        "assessment.memberIntro": "증상, 식사 및 수면 정보를 바탕으로 더 자세한 일회성 웰니스 요약을 받을 수 있습니다. 의학적 평가나 진단이 아닙니다.",
        "assessment.submitMember": "회원 웰니스 요약 제출",
        "assessment.vipUpsell": "VIP 일회성 웰니스 요약이 필요하신가요?",
        "assessment.vipUpgrade": "업그레이드 — $100",
        "assessment.vipTitle": "건강 평가",
        "assessment.vipIntro": "생활습관 정보를 포함해 입력한 내용을 바탕으로 확장된 일회성 웰니스 요약을 제공합니다. 의료 위험을 예측하거나 진단하지 않습니다.",
        "assessment.submitVip": "확장 웰니스 요약 제출",
        "education.nav.publicHealth": "공중보건 및 예방",
        "education.nav.biology": "인체 생물학 및 생리학",
        "education.nav.diseases": "질병 및 병태생리학",
        "education.nav.diagnostics": "진단 및 바이오마커",
        "education.nav.performance": "인간 수행능력 및 생활습관",
        "education.nav.technology": "헬스 기술 및 시스템",
        "education.nav.research": "과학 연구 및 근거",
        "education.publicHealth.title": "공중보건 및 예방 프레임워크",

        "education.oral.title": "구강 건강 관리",

        "education.detox.title": "신체 시스템",

        "education.foundation.eyebrow": "학습 방법",
        "education.foundation.title": "서로 연결된 건강 프레임워크",
        "education.foundation.body": "과학을 배우고, 작동 원리를 이해하며, 실질적인 관리 방법을 적용하고, 결과를 검토합니다. 인체 생물학과 수면·회복은 여섯 학습 영역 전반에 통합됩니다.",
    }
        // About page
        "about.eyebrow": "Health Management 소개",
        "about.heroTitle": "건강 반응은 사람마다 다릅니다. 더 나은 이해는 더 나은 정보에서 시작됩니다.",
        "about.heroIntro": "Health Management는 건강 서비스, 관련 제품 및 실용적인 교육을 연결합니다. 일상적인 건강 정보를 체계적인 분석과 안내로 연결하면서 개인마다 신체 반응이 다를 수 있음을 고려합니다.",
        "about.philosophyTitle": "우리의 철학",
        "about.philosophyBody": "같은 음식, 활동 또는 일상 습관도 사람마다 다른 영향을 줄 수 있습니다. 건강은 영양, 수면, 움직임, 환경 및 개인의 생리적 특성 등 서로 영향을 주는 여러 요인에 의해 달라집니다. 하나의 수치나 단일 요인에 의존하기보다 전체적인 관점에서 건강을 이해하도록 돕습니다.",
        "about.step1": "다양한 정보 입력",
        "about.step2": "개인별 반응",
        "about.step3": "더 나은 건강 의사결정",
        "about.systemTitle": "통합적 접근 방식",
        "about.systemBody": "건강 관리 프레임워크는 개인의 관찰, 생활 습관 정보 및 관련 측정값을 함께 살펴봅니다. 이러한 정보를 정리하고 검토하여 현재 상황을 더 명확히 이해하고 다음 단계를 고려하도록 돕습니다.",
        "about.systemCard1Title": "건강 정보",
        "about.systemCard1Body": "관련 증상, 일상 습관, 개인 관찰 및 이용 가능한 측정 정보.",
        "about.systemCard2Title": "체계적인 분석",
        "about.systemCard2Body": "정보를 정리하고 일반적인 관계를 설명하며 추가로 살펴볼 주제를 파악합니다.",
        "about.systemCard3Title": "실용적인 안내",
        "about.systemCard3Body": "일반적인 교육 정보를 제공하고 적절한 다음 단계를 고려하도록 돕습니다.",
        "about.systemNote": "홈페이지의 전체 모니터링 및 분석 도표는 더 넓은 플랫폼 구상을 나타냅니다. 웨어러블 기기의 지속 모니터링이나 자동 이미지 분석과 같은 일부 기능은 개념 단계 또는 향후 가능성이며 현재 제공되는 서비스가 아닙니다.",
        "about.businessTitle": "제공 서비스",
        "about.businessIntro": "Health Services가 핵심 사업이며 Marketplace와 Education Hub는 이를 지원하는 사업입니다.",
        "about.serviceTitle": "건강 서비스",
        "about.serviceBody": "핵심 사업입니다. 현재는 서비스 범위와 개인정보 보호 경계를 명확히 한 일회성 건강 정보 및 웰니스 교육 검토를 제공합니다.",
        "about.serviceLink": "건강 서비스 보기",
        "about.marketTitle": "마켓플레이스",
        "about.marketBody": "건강 관련 제품을 제공하는 지원 영역입니다. 제품 구매는 선택 사항이며 건강 정보 서비스와 별개입니다.",
        "about.marketLink": "마켓플레이스 방문",
        "about.educationTitle": "교육 허브",
        "about.educationBody": "디지털 PDF, 동영상 및 체계적인 학습 자료를 포함한 실용적인 건강·과학 교육 자료를 제공하는 지원 영역입니다.",
        "about.educationLink": "교육 허브 보기",
        "about.methodTitle": "콘텐츠 개발 방식",
        "about.method1Title": "연구 및 검토",
        "about.method1Body": "과학적 자료와 체계적인 조사를 바탕으로 콘텐츠를 개발하고, 명확성·정확성·적절한 범위를 사람이 검토합니다.",
        "about.method2Title": "실용적인 전달",
        "about.method2Body": "정보를 명확한 설명, 시각 자료 및 다양한 대상에 적합한 학습 형식으로 구성합니다.",
        "about.boundariesTitle": "중요한 서비스 범위",
        "about.boundariesBody": "웹사이트 콘텐츠와 현재 제공되는 정보 서비스는 일반적인 건강 및 교육 정보입니다. 의료 상담, 진단, 치료 또는 응급 진료를 대체하지 않습니다. 임상적 결정은 적절한 자격을 갖춘 의료 전문가와 상의해야 합니다.",

};
