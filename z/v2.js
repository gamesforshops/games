/* زايد.. باني الاتحاد - النسخة الأكبر (v2): مستويات جديدة، ألعاب سحب وإفلات، معرض صور، ستيكرات، شهادة، أوفلاين */
(function(){
"use strict";
const IMGS = {
  zayed:{f:"img/zayed.jpg", cap:"الشيخ زايد بن سلطان آل نهيان خلال زيارة وزير الدفاع الأمريكي لأبوظبي، 5 نوفمبر 1998", lic:"ملك عام (عمل حكومي أمريكي)", by:"وزارة الدفاع الأمريكية، تصوير R. D. Ward", page:"https://commons.wikimedia.org/wiki/File:Zayid_bin_Sultan_Al_Nuhayyan_1998.jpg"},
  oasis:{f:"img/oasis.jpg", cap:"واحة العين", lic:"CC BY 3.0 pl", by:"Radosław Botev", page:"https://commons.wikimedia.org/wiki/File:Al-Ain_Oasis_(1).jpg"},
  hosn:{f:"img/hosn.jpg", cap:"ساحة قصر الحصن في أبوظبي", lic:"ملك عام", by:"مصوّر ويكيميديا (Myself)", page:"https://commons.wikimedia.org/wiki/File:AlHosn04.JPG"},
  oryx:{f:"img/oryx.jpg", cap:"المها العربي في جزيرة صير بني ياس (2012)", lic:"CC BY-SA 3.0", by:"Losttraveller", page:"https://commons.wikimedia.org/wiki/File:Sir_Bani_Yas_-Arabisk_oryx.JPG"},
  mosque:{f:"img/mosque.jpg", cap:"الطريق إلى جامع الشيخ زايد الكبير", lic:"CC BY 2.0", by:"Guilhem Vellut", page:"https://commons.wikimedia.org/wiki/File:Sheikh_Zayed_Grand_Mosque_@_Abu_Dhabi_(15856602738).jpg"},
  zlula:{f:"img/zlula.jpg", cap:"الشيخ زايد مع الرئيس البرازيلي لولا دا سيلفا في أبوظبي، 2003", lic:"CC BY 3.0 br", by:"Antônio Milena / Agência Brasil", page:"https://commons.wikimedia.org/wiki/File:Luiz_In%C3%A1cio_Lula_da_Silva_and_Zayed_bin_Sultan_Al_Nahyan_on_December_7,_2003.jpg"},
  zport:{f:"img/zport.jpg", cap:"الشيخ زايد بن سلطان آل نهيان، 2003", lic:"CC BY 3.0 br", by:"Antônio Milena / Agência Brasil", page:"https://commons.wikimedia.org/wiki/File:Zayed_bin_Al_Nahayan_(cropped).jpg"},
  zmfm:{f:"img/zmfm.jpg", cap:"الشيخ زايد والشيخ راشد بن سعيد ومحمد الغز بعد قيام الاتحاد", lic:"CC BY-SA 4.0", by:"UAEHistory1972", page:"https://commons.wikimedia.org/wiki/File:MFM1.jpg"},
  zgreen:{f:"img/zgreen.jpg", cap:"الشيخ زايد يتسلّم شتلة في أول مشروع تخضير في الإمارات", lic:"CC BY-SA 4.0", by:"Faisad Wadwai", page:"https://commons.wikimedia.org/wiki/File:Mian_Ataullah_with_High_Highness.jpg"},
  zegypt:{f:"img/zegypt.jpg", cap:"الشيخ زايد خلال زيارة لمصر", lic:"CC BY 4.0", by:"سيف121", page:"https://commons.wikimedia.org/wiki/File:40053178989055ae.jpg"},
  zpass:{f:"img/zpass.jpg", cap:"جواز سفر الشيخ زايد الصادر سنة 1951", lic:"ملك عام (PD-1996)", by:"persiangulfstudies", page:"https://commons.wikimedia.org/wiki/File:1951_passport_of_the_founder_of_UAE.jpg"},
  ztv:{f:"img/ztv.jpg", cap:"الشيخ زايد في لقاء غير رسمي مع الصحفي حمدي نصر، 1995", lic:"CC BY-SA 4.0", by:"Shorbagy82", page:"https://commons.wikimedia.org/wiki/File:%D9%85%D9%82%D8%A7%D8%A8%D9%84%D8%A9_%D8%BA%D9%8A%D8%B1_%D8%A8%D8%B1%D9%88%D8%AA%D9%88%D9%83%D9%88%D9%84%D9%8A%D8%A9_%D9%84%D9%80_%D8%AD%D9%85%D8%AF%D9%8A_%D9%86%D8%B5%D8%B1_%D9%85%D8%B9_%D8%A7%D9%84%D8%B4%D9%8A%D8%AE_%D8%B2%D8%A7%D9%8A%D8%AF_%D8%B1%D8%A6%D9%8A%D8%B3_%D8%A7%D9%84%D8%A5%D9%85%D8%A7%D8%B1%D8%A7%D8%AA_%D9%81%D9%8A_%D8%B9%D8%A7%D9%85_1995.webp"},
  fort:{f:"img/fort.jpg", cap:"قلعة الجاهلي في العين", lic:"CC BY 2.0", by:"Dr. Norbert Heidenbluth", page:"https://commons.wikimedia.org/wiki/File:Al_Ain_(Abu_Dhabi)-_Fort_Al_Jahili.jpg"},
  hosp:{f:"img/hosp.jpg", cap:"مستشفى الواحة في العين (مستشفى كناد اليوم)", lic:"CC BY-SA 3.0", by:"haroon_tt", page:"https://commons.wikimedia.org/wiki/File:Oasis_Hospital-_Al-Ain_-_panoramio.jpg"},
  bridge:{f:"img/bridge.jpg", cap:"جسر الشيخ زايد في أبوظبي", lic:"CC BY 2.0", by:"Ali from Riyadh", page:"https://commons.wikimedia.org/wiki/File:%D8%AC%D8%B3%D8%B1_%D8%A7%D9%84%D8%B4%D9%8A%D8%AE_%D8%B2%D8%A7%D9%8A%D8%AF.jpg"},
  szroad:{f:"img/szroad.jpg", cap:"شارع الشيخ زايد في دبي ليلًا", lic:"CC BY-SA 3.0", by:"Simisa", page:"https://commons.wikimedia.org/wiki/File:2008-03-21_Sheikh_Zayed_Street,_Dubai.jpg"},
  city:{f:"img/city.jpg", cap:"أبوظبي من الجو، 2013", lic:"CC BY 3.0", by:"Валерий Дед (Valery Ded)", page:"https://commons.wikimedia.org/wiki/File:Abu_Dhabi_2013_-_panoramio.jpg"},
};
if(window.IMGDATA)for(const k in IMGS)if(IMGDATA[k])IMGS[k].f=IMGDATA[k];

/* ---------- مصادر جديدة ---------- */
Object.assign(SRC,{
  adl:{n:"حكومة أبوظبي - إرث الشيخ زايد", u:"https://www.abudhabi.gov.ae/en/about-the-government/sheikh-zayeds-legacy"},
  kanad:{n:"مستشفى كناد - تاريخنا", u:"https://kanadhospital.org/our-history/"},
  natlhosp:{n:"ذا ناشونال - مستشفى الواحة يحتفل بـ 50 سنة", u:"https://www.thenationalnews.com/uae/health/oasis-hospital-celebrates-50-years-of-care-for-a-community-1.597031"},
  unu:{n:"جامعة الأمم المتحدة - أبوظبي بعد النفط", u:"https://archive.unu.edu/unupress/unupbooks/80143e/80143E05.htm"},
  oryx2:{n:"ذا ناشونال - المها العربي في محمية أبوظبي (2015)", u:"https://www.thenationalnews.com/uae/environment/arabian-oryx-thriving-at-abu-dhabi-sanctuary-1.69958"},
  szgmc:{n:"مركز جامع الشيخ زايد الكبير", u:"https://www.szgmc.gov.ae/en/islamic-architecture/overview"},
  visit:{n:"زوروا أبوظبي - حقائق عن الجامع", u:"https://visitabudhabi.ae/en/plan-your-trip/article-hub/facts-about-szgm"},
  wam50:{n:"وكالة أنباء الإمارات - مبادئ الخمسين", u:"https://www.wam.ae/en/article/hszrczm4-uae-announces-%E2%80%98the-principles-the-50%E2%80%99-pave"},
  cunion:{n:"ويكيميديا كومنز - بيت الاتحاد في دبي 1971", u:"https://commons.wikimedia.org/wiki/File:After_the_flag_raising_ceremony_at_the_Union_House_in_Dubai.jpg"}
});

/* ---------- الأبواب والمستويات الجديدة ---------- */
const NEWCH = [
  {icon:"🏗️", title:"عصر البناء", sub:"مدارس ومستشفيات وبترول"},
  {icon:"🕌", title:"الإرث", sub:"جامع وخريطة وخطط الخمسين"}
];
function lv(ch,icon,year,title,s1,src1,s2,src2,game,cfg,fact,fsrc,photo,gtitle){
  return {id:"", ch:ch, icon:icon, year:year, title:title, story:[{t:s1,s:src1},{t:s2,s:src2}], game:game, cfg:cfg, fact:{t:fact,s:fsrc}, photo:photo, isNew:true};
}
const NEWLV = [
 lv(0,"🏫","1946","العين بتتغير",
  "سنة 1946، الشيخ زايد بقى ممثل الحاكم في العين، وكان عمره 29 سنة.","adl",
  "العين كانت محتاجة مية وموارد. فجاب المية للأرض، وبنى أول مدرسة وأول مستشفى وسوق مغطى.","adl",
  "dlink",{title:"وصّل كل حاجة بفايدتها",hint:"اسحب الكارت وسيبه على اللي يناسبه.",pairs:[["💧 المية","🌱 تزرع الأرض"],["🏫 المدرسة","📚 تتعلم"],["🏥 المستشفى","💊 تتعالج"],["🛒 السوق المغطى","🥕 تشتري وتبيع"]]},
  "في العين، بنى الشيخ زايد أول مدرسة وأول مستشفى وأول سوق مغطى، وجاب المية لزراعة الأرض.","adl","oasis"),
 lv(0,"🏥","1960","مستشفى الواحة",
  "سنة 1960، الشيخ زايد وأخوه الشيخ شخبوط دعوا الدكتور باتريك والدكتورة مارين كينيدي يفتحوا مستشفى في العين.","kanad",
  "ساعتها حوالي نص الأطفال ما كانوش بيعيشوا، والسل والملاريا منتشرين. المستشفى ده اسمه دلوقتي مستشفى كناد.","natlhosp",
  "tline",{title:"رتّب الأحداث بالصور",events:[
    {i:"🧒",t:"الشيخ زايد بقى ممثل الحاكم في العين",y:1946},
    {i:"🏥",t:"افتتاح مستشفى الواحة في العين",y:1960},
    {i:"🛢️",t:"أول شحنة بترول من حقل بحري في أبوظبي",y:1962},
    {i:"👑",t:"الشيخ زايد بقى حاكم أبوظبي",y:1966}]},
  "سنة 1960 جه الدكتور باتريك والدكتورة مارين كينيدي العين بدعوة من الشيخ زايد وأخوه الشيخ شخبوط، وبدأوا مستشفى الواحة، اللي اسمه دلوقتي مستشفى كناد.","kanad",null),
 lv(0,"🛢️","1962 - 1967","البترول بيبني",
  "أول شحنة بترول من حقل بحري في أبوظبي خرجت سنة 1962.","oil",
  "ودخل الدولة زاد من 7.4 مليون جنيه إسترليني سنة 1965 لـ 29.9 مليون سنة 1967.","unu",
  "catch",{good:["🏫","🏥","🛣️","💧"],bad:["🗑️","💸"],legend:"اجمع المدارس والمستشفيات والطرق والمية. وابعد عن الزبالة والفلوس الضايعة.",need:10,time:28},
  "لما الشيخ زايد زوّد إنتاج البترول، دخل الدولة زاد من 7.4 مليون جنيه إسترليني سنة 1965 لـ 29.9 مليون سنة 1967.","unu","hosn"),
 lv(0,"🦌","صير بني ياس","المها ترجع",
  "المها العربي كان قرّب يختفي من البرية. فالشيخ زايد أمر بجمع جزء من اللي فاضل منه ونقله لجزيرة صير بني ياس.","oryx",
  "النهارده الجزيرة ملجأ للمها، وفيها قطيع حوالي 500 مها بيتحرك براحته (حسب ذا ناشونال 2015).","oryx2",
  "oryx",{need:6,time:26},
  "لما كان المها العربي قليل جدًا في البرية، أمر الشيخ زايد ينقلوا جزء منه لجزيرة صير بني ياس، والمحمية النهارده مزدهرة.","oryx","oryx"),
 lv(1,"🕌","1996 - 2007","جامع الشيخ زايد الكبير",
  "الشيخ زايد كان نفسه يبني جامع يعكس وسطية الإسلام.","szgmc",
  "البناء بدأ يوم 5 نوفمبر 1996، والجامع اتفتح للناس يوم 20 ديسمبر 2007.","visit",
  "tline",{title:"رتّب قصة الجامع",events:[
    {i:"🏗️",t:"بدء بناء جامع الشيخ زايد الكبير",y:1996},
    {i:"🤲",t:"رحيل الشيخ زايد ودفنه في ساحة الجامع",y:2004},
    {i:"🎉",t:"افتتاح الجامع للناس",y:2007}]},
  "الجامع بدأ بناؤه يوم 5 نوفمبر 1996 واتفتح يوم 20 ديسمبر 2007. وفي ساحته دُفن الشيخ زايد.","visit","mosque"),
 lv(1,"🗺️","الإمارات السبع","ركّب خريطة الإمارات",
  "بعد قيام الاتحاد بقت الإمارات سبع: أبوظبي ودبي والشارقة وعجمان وأم القيوين والفجيرة ورأس الخيمة.","uae",
  "وأبوظبي هي العاصمة. شاهين الصقر محتاج مساعدتك يركّب كل إمارة في مكانها!","flag",
  "emap",{title:"ركّب الإمارات السبع",hint:"اسحب اسم كل إمارة وسيبه على مكانها في الخريطة."},
  "الإمارات سبع: أبوظبي (العاصمة)، دبي، الشارقة، عجمان، أم القيوين، الفجيرة، ورأس الخيمة.","flag",null),
 lv(1,"🔟","2021","مبادئ الخمسين",
  "يوم 5 سبتمبر 2021 أعلنت الإمارات «مبادئ الخمسين»، وده جزء من حملة «مشاريع الخمسين».","wam50",
  "هي عشرة مبادئ، بتكون مرجع لمؤسسات الدولة في الخمسين سنة الجاية.","wam50",
  "balloon",{need:10,time:30,legend:"فرقع البالونات اللي عليها 10 بس: «مبادئ الخمسين» عشرة مبادئ.",good:["10"],bad:["5","50","7"]},
  "«مبادئ الخمسين» عشرة مبادئ أعلنتها الإمارات يوم 5 سبتمبر 2021 كمرجع لمؤسسات الدولة في الخمسين سنة الجاية.","wam50",null),
 lv(1,"🧭","من العين لدبي","كل مكان وحكايته",
  "كل حاجة قابلناها في الرحلة لسه موجودة النهارده، من العين لأبوظبي لدبي.","uae",
  "ويوم 2 ديسمبر 1971 اتجمع الشيخ زايد وحكام الإمارات في بيت الاتحاد بدبي.","cunion",
  "dlink",{title:"وصّل الحكاية بمكانها",hint:"اسحب كل كارت لمكانه.",pairs:[["🏥 مستشفى الواحة","العين"],["🕌 جامع الشيخ زايد الكبير","أبوظبي"],["🦌 المها العربي","صير بني ياس"],["🇦🇪 بيت الاتحاد 1971","دبي"]]},
  "في 2 ديسمبر 1971 اتصوّر الشيخ زايد وحكام الشارقة ودبي وعجمان والفجيرة في بيت الاتحاد بدبي (ولي عهد أم القيوين حضر بدل الحاكم).","cunion","")
];

/* ---------- صور لمستويات قديمة ---------- */
const LVK={L1:"fort",L2:"zpass",L18:"zmfm",N2:"hosp",L66:"city",L72:"szroad",L75:"zport",L76:"ztv",L77:"bridge",L86:"zlula",L97:"zgreen"};
/* ---------- حقن المستويات: قبل الباب الأخير بدون ما نغيّر أرقام التقدم القديم ---------- */
(function(){
  const lastCh = CHAPS.length-1;               // الباب الأخير القديم
  CHAPS.splice(lastCh,0,...NEWCH);              // الأبواب الجديدة قبله
  CH.forEach(c=>{ if(c.ch===lastCh) c.ch=lastCh+NEWCH.length; });
  const at = CH.findIndex(c=>c.ch===lastCh+NEWCH.length);
  const add = NEWLV.map((l,k)=>Object.assign({},l,{id:"N"+(k+1), ch:lastCh+l.ch, sub:NEWCH[l.ch].title}));
  CH.splice(at<0?CH.length:at,0,...add);
  CH.forEach(c=>{ if(LVK[c.id]&&!c.photo) c.photo=LVK[c.id]; });
})();

/* ---------- CSS ---------- */
const css = document.createElement("style");
css.textContent = `
.dtray{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0;min-height:52px}
.dchip{touch-action:none;user-select:none;-webkit-user-select:none;background:#fff6e2;border:3px solid #ecd6ad;border-radius:16px;padding:10px 12px;font-family:inherit;font-weight:800;font-size:16px;cursor:grab;box-shadow:0 4px 0 #e6cf9f;position:relative;z-index:2;color:var(--ink)}
.dchip.drag{z-index:40;box-shadow:0 12px 24px rgba(0,0,0,.3);transition:none;border-color:var(--gold)}
.dchip.sel{border-color:var(--gold);background:#fff0c7}
.dchip.back{transition:transform .28s cubic-bezier(.3,1.6,.5,1)}
.dchip.placed{cursor:default;border-color:var(--green);background:#e6f7ee;box-shadow:0 3px 0 #a8dcc0;animation:popin .45s ease}
@keyframes popin{0%{transform:scale(.4)}60%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.shake{animation:shake .35s}
.dslots{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
.dzone{min-height:76px;border:3px dashed #d9b97a;border-radius:16px;background:rgba(255,255,255,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px;text-align:center;font-weight:800;font-size:15px;line-height:1.4;transition:background .15s,border-color .15s}
.dzone.hot{background:#fff0c7;border-color:var(--gold);transform:scale(1.04)}
.dzone.ok{border-style:solid;border-color:var(--green);background:#e6f7ee}
.dzone .dc{font-size:14px}
.mapwrap{position:relative;width:100%;aspect-ratio:360/300;border-radius:18px;overflow:hidden;border:3px solid #e8cfa4;background:#bfe6ff;margin:8px 0;touch-action:none}
.mapwrap svg{position:absolute;inset:0;width:100%;height:100%}
.mz{position:absolute;width:15%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:3px dashed #7a5a22;background:rgba(255,250,240,.75);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;color:#7a5a22;transition:background .15s,transform .15s}
.mz.hot{background:#fff0c7;border-color:var(--gold);transform:translate(-50%,-50%) scale(1.2)}
.mz.ok{border:3px solid var(--green);background:#e6f7ee;width:21%;border-radius:14px;aspect-ratio:auto;padding:3px 2px;font-size:11.5px;line-height:1.2;z-index:3;animation:popin .45s}
.mz .dchip{padding:0;border:0;background:none;box-shadow:none;font-size:11.5px;animation:none}
.tl{display:flex;flex-direction:column;gap:8px;margin:10px 0}
.tslot{display:flex;align-items:center;gap:10px;min-height:58px;border:3px dashed #d9b97a;border-radius:16px;background:rgba(255,255,255,.55);padding:6px 10px;font-weight:800;font-size:15px}
.tslot .n{width:30px;height:30px;border-radius:50%;background:#e8d5b3;display:flex;align-items:center;justify-content:center;font-size:15px;flex:none}
.tslot.ok{border-style:solid;border-color:var(--green);background:#e6f7ee;animation:popin .45s}
.tslot .ti{font-size:30px;flex:none}
.tslot .yr{margin-inline-start:auto;background:var(--gold);color:#3a2a06;border-radius:10px;padding:2px 8px;font-size:14px;flex:none}
.tcards{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.tcard{background:#fff6e2;border:3px solid #ecd6ad;border-radius:18px;padding:10px 6px;font-family:inherit;font-weight:800;font-size:14px;line-height:1.4;cursor:pointer;box-shadow:0 4px 0 #e6cf9f;color:var(--ink);min-height:96px}
.tcard .big{display:block;font-size:34px;margin-bottom:4px}
.tcard:active{transform:translateY(3px);box-shadow:0 1px 0 #e6cf9f}
.tcard.gone{visibility:hidden}
.lvphoto{margin:10px 0 0;border-radius:16px;overflow:hidden;border:3px solid var(--gold);background:#2a2118}
.lvphoto img{display:block;width:100%;height:auto;max-height:260px;object-fit:cover}
.lvphoto figcaption{background:#fffaf0;padding:6px 8px;font-size:12px;line-height:1.55;color:var(--muted);text-align:center}
.lvphoto figcaption a{color:var(--green-d)}
.sticker{margin:12px 0 4px;padding:12px;border-radius:18px;background:linear-gradient(180deg,#fff3cf,#ffe49a);border:2px dashed #e0a02a;font-weight:800;color:#5a3d06;animation:popin .6s ease}
.sticker .sb{font-size:54px;display:inline-block;animation:wig 1.2s ease-in-out infinite}
@keyframes wig{0%,100%{transform:rotate(-8deg) scale(1)}50%{transform:rotate(8deg) scale(1.15)}}
.stgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:10px 0}
.stg{aspect-ratio:1;border-radius:14px;background:#fff6e2;border:2px solid #ecd6ad;display:flex;align-items:center;justify-content:center;font-size:28px}
.stg.off{filter:grayscale(1);opacity:.35}
.gal{display:grid;grid-template-columns:1fr;gap:12px;margin:10px 0}
.pbtn{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--green);background:#fff;color:var(--green-d);border-radius:999px;padding:6px 14px;font-family:inherit;font-weight:800;font-size:15px;cursor:pointer;margin-top:6px}
.cfx{position:fixed;pointer-events:none;z-index:70;font-size:30px;animation:cfy 1.1s ease-out forwards}
@keyframes cfy{0%{transform:translateY(0) scale(.5);opacity:1}100%{transform:translateY(-120px) scale(1.5);opacity:0}}
.certc{width:100%;height:auto;border-radius:14px;border:2px solid #e8cfa4;background:#fff}
.nameinp{width:100%;font-family:inherit;font-size:18px;font-weight:700;padding:12px;border-radius:14px;border:2px solid #ecd6ad;background:#fff;text-align:center;margin-top:8px}
`;
document.head.appendChild(css);

/* ---------- أدوات صغيرة ---------- */
const PRAISE=["برافو! 🎉","شاهين فرحان بيك! 🦅","ممتاز يا بطل!","تمام كده! ⭐","إيه الشطارة دي!","صح الصح! 👏"];
function praise(){ return PRAISE[Math.floor(Math.random()*PRAISE.length)]; }
function fx(emoji,x,y){ const d=document.createElement("div"); d.className="cfx"; d.textContent=emoji; d.style.left=(x-15)+"px"; d.style.top=(y-15)+"px"; document.body.appendChild(d); setTimeout(()=>d.remove(),1200); }
function burst(x,y,list){ (list||["⭐","✨","🦅","🎉"]).forEach((e,k)=>setTimeout(()=>fx(e,x+(k-1.5)*26,y),k*70)); }
let streak=0;
function good(node,doneCount,total){
  SFX.good(); streak++;
  const r=node.getBoundingClientRect(); burst(r.left+r.width/2,r.top,["⭐","✨"]);
  toast(praise());
  if(streak%3===0 && doneCount<total){ confetti(60); SFX.win(); setTimeout(()=>toast("🎁 مفاجأة! نجمة إضافية من شاهين"),700); }
}
function bad(node){ streak=0; SFX.bad(); node.classList.remove("shake"); void node.offsetWidth; node.classList.add("shake"); }

/* ---------- محرك السحب والإفلات ---------- */
function drag(chips, zones, tryDrop, hotCls){
  let cur=null, sx=0, sy=0, moved=false, sel=null;
  const near=(x,y)=>{ let best=null,bd=1e9; zones.forEach(z=>{ if(z.dataset.full) return; const r=z.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2; const inside=x>=r.left-16&&x<=r.right+16&&y>=r.top-16&&y<=r.bottom+16; const d=Math.hypot(x-cx,y-cy); if(inside&&d<bd){bd=d;best=z;} }); return best; };
  chips.forEach(ch=>{
    ch.addEventListener("pointerdown",e=>{ if(ch.classList.contains("placed")) return; e.preventDefault(); try{ch.setPointerCapture(e.pointerId);}catch(_){} cur=ch; sx=e.clientX; sy=e.clientY; moved=false; ch.classList.remove("back"); ch.classList.add("drag"); SFX.tap(); });
    ch.addEventListener("pointermove",e=>{ if(cur!==ch) return; const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>8) moved=true; ch.style.transform="translate("+dx+"px,"+dy+"px) scale(1.08)"; const h=near(e.clientX,e.clientY); zones.forEach(z=>z.classList.toggle("hot",z===h)); });
    const end=e=>{ if(cur!==ch) return; cur=null; ch.classList.remove("drag"); zones.forEach(z=>z.classList.remove("hot"));
      if(!moved){ ch.style.transform=""; if(sel&&sel!==ch) sel.classList.remove("sel"); sel=ch; ch.classList.add("sel"); return; }
      const z=near(e.clientX,e.clientY); ch.classList.add("back"); ch.style.transform="";
      if(z){ const ok=tryDrop(ch,z); if(!ok){ bad(ch); } } else { SFX.tap(); }
    };
    ch.addEventListener("pointerup",end); ch.addEventListener("pointercancel",end);
  });
  zones.forEach(z=>z.addEventListener("click",()=>{ if(sel&&!z.dataset.full){ const c=sel; sel.classList.remove("sel"); sel=null; const ok=tryDrop(c,z); if(!ok) bad(c); } }));
}

/* ---------- لعبة 1: سحب الكروت لمكانها ---------- */
GAMES.dlink=function(i,cfg){
  const pairs=cfg.pairs; let done=0, mistakes=0; streak=0;
  shell((cfg.title||"وصّل")+" 🧲", cfg.hint||"اسحب الكارت وسيبه على اللي يناسبه.", `<div class="dtray" id="dt"></div><div class="dslots" id="ds"></div><div class="muted center" id="dm">0 / ${pairs.length}</div>`);
  const tray=el("#dt"), slots=el("#ds"), dm=el("#dm");
  const chips=shuffle(pairs.map((p,k)=>({t:p[0],k}))).map(it=>{ const b=document.createElement("div"); b.className="dchip"; b.textContent=it.t; b.dataset.k=it.k; tray.appendChild(b); return b; });
  const zones=shuffle(pairs.map((p,k)=>({t:p[1],k}))).map(it=>{ const z=document.createElement("div"); z.className="dzone"; z.dataset.k=it.k; z.innerHTML='<span class="dc">'+esc(it.t)+'</span>'; slots.appendChild(z); return z; });
  drag(chips,zones,(c,z)=>{
    if(c.dataset.k!==z.dataset.k){ mistakes++; z.classList.add("shake"); setTimeout(()=>z.classList.remove("shake"),400); toast("جرّب مكان تاني 🙂"); return false; }
    z.dataset.full="1"; z.classList.add("ok"); c.classList.remove("back"); c.style.transform=""; c.classList.add("placed"); z.appendChild(c); done++; dm.textContent=done+" / "+pairs.length;
    good(z,done,pairs.length); if(done>=pairs.length) finish(i,starsBy(mistakes),100); return true;
  });
};

/* ---------- لعبة 2: خريطة الإمارات السبع ---------- */
const EM=[["أبوظبي",26,73],["دبي",46,53],["الشارقة",57,43],["أم القيوين",75,24],["عجمان",67,34],["رأس الخيمة",88,14],["الفجيرة",89,45]];
GAMES.emap=function(i,cfg){
  let done=0, mistakes=0; streak=0;
  const svg='<svg viewBox="0 0 360 300" preserveAspectRatio="none"><rect width="360" height="300" fill="#bfe6ff"/><path d="M0,200 L110,175 L170,135 L240,85 L300,50 L360,20 L360,300 L0,300 Z" fill="#f3d9a4" stroke="#c99a4b" stroke-width="3"/><path d="M335,95 L360,85 L360,200 L338,175 Z" fill="#bfe6ff"/><text x="50" y="80" font-size="15" fill="#4d86b0" font-weight="700">الخليج العربي</text><text x="278" y="168" font-size="12" fill="#4d86b0" font-weight="700">خليج عُمان</text><text x="80" y="285" font-size="12" fill="#a97b2d">خريطة مبسطة (الأحجام مش بالمقياس)</text></svg>';
  shell((cfg.title||"ركّب الإمارات")+" 🗺️", cfg.hint||"اسحب اسم كل إمارة وسيبه على مكانها.", `<div class="dtray" id="dt"></div><div class="mapwrap" id="mw">${svg}</div><div class="muted center" id="dm">0 / 7</div>`);
  const tray=el("#dt"), mw=el("#mw"), dm=el("#dm");
  const chips=shuffle(EM.map((e,k)=>({t:e[0],k}))).map(it=>{ const b=document.createElement("div"); b.className="dchip"; b.textContent=it.t; b.dataset.k=it.k; tray.appendChild(b); return b; });
  const zones=EM.map((e,k)=>{ const z=document.createElement("div"); z.className="mz"; z.dataset.k=k; z.style.left=e[1]+"%"; z.style.top=e[2]+"%"; z.textContent="؟"; mw.appendChild(z); return z; });
  drag(chips,zones,(c,z)=>{
    if(c.dataset.k!==z.dataset.k){ mistakes++; z.classList.add("shake"); setTimeout(()=>z.classList.remove("shake"),400); toast("مش هنا. فكّر في الموقع 🙂"); return false; }
    z.dataset.full="1"; z.textContent=""; z.classList.add("ok"); c.classList.remove("back"); c.style.transform=""; c.classList.add("placed"); z.appendChild(c); done++; dm.textContent=done+" / 7";
    good(z,done,7); if(done>=7) finish(i,starsBy(mistakes),120); return true;
  });
};

/* ---------- لعبة 3: خط الزمن بالصور ---------- */
GAMES.tline=function(i,cfg){
  const ev=cfg.events; let next=0, mistakes=0; streak=0;
  shell((cfg.title||"رتّب الأحداث")+" ⏳","اضغط على الصورة اللي حصلت الأول، وبعدها اللي بعدها.",`<div class="tl" id="tl"></div><div class="tcards" id="tc"></div><div class="muted center" id="tm">الأول إيه؟</div>`);
  const tl=el("#tl"), tc=el("#tc"), tm=el("#tm");
  ev.forEach((e,k)=>{ const s=document.createElement("div"); s.className="tslot"; s.id="ts"+k; s.innerHTML='<span class="n">'+(k+1)+'</span><span class="muted">؟</span>'; tl.appendChild(s); });
  shuffle(ev.map((e,k)=>({e,k}))).forEach(it=>{
    const b=document.createElement("button"); b.type="button"; b.className="tcard"; b.innerHTML='<span class="big">'+it.e.i+'</span>'+esc(it.e.t);
    b.onclick=()=>{
      if(it.k===next){ const s=el("#ts"+next); s.classList.add("ok"); s.innerHTML='<span class="ti">'+it.e.i+'</span><span>'+esc(it.e.t)+'</span><span class="yr">'+it.e.y+'</span>'; b.classList.add("gone"); next++; good(s,next,ev.length); tm.textContent=next<ev.length?"تمام! وبعده إيه؟":"ترتيب ممتاز!"; if(next>=ev.length) finish(i,starsBy(mistakes),110); }
      else { mistakes++; bad(b); tm.textContent="لأ، فكّر تاني 🙂"; }
    };
    tc.appendChild(b);
  });
};

/* ---------- صور المحطات + ستيكرات بعد كل مستوى ---------- */
if(!S.stk) S.stk={};
function photoHTML(key){ const p=IMGS[key]; if(!p) return ""; return '<figure class="lvphoto"><img src="'+p.f+'" alt="'+esc(p.cap)+'" loading="lazy" onerror="this.parentNode.style.display=\'none\'"><figcaption>'+esc(p.cap)+' · الصورة: '+esc(p.lic)+' · '+esc(p.by)+' · <a href="'+p.page+'" target="_blank" rel="noopener">المصدر</a></figcaption></figure>'; }
const _fact=screenFact;
screenFact=function(i,stars){
  _fact(i,stars);
  const c=CH[i];
  S.stk=S.stk||{}; const isNew=!S.stk[c.id]; S.stk[c.id]=1; save();
  const box=el(".fact"); if(!box) return;
  let extra="";
  if(c.photo) extra+=photoHTML(c.photo);
  extra+='<div class="sticker"><div class="sb">'+c.icon+'</div><div>'+(isNew?"🎁 استلمت ستيكر جديد: ":"ستيكرك: ")+esc(c.title)+'</div><div class="muted">'+Object.keys(S.stk).length+' ستيكر في الألبوم</div></div>';
  box.insertAdjacentHTML("afterend",extra);
  if(isNew){ setTimeout(()=>{ confetti(70); },250); }
};
/* ---------- شاشات: معرض الصور، ألبوم الستيكرات، الشهادة ---------- */
function screenGallery(){
  const all=Object.keys(IMGS).map(k=>photoHTML(k)).join("");
  app.innerHTML=`${hud()}<div class="card"><h2>📸 معرض الصور</h2><p class="muted">صور حقيقية من ويكيميديا كومنز. تحت كل صورة اسم المصوّر والترخيص ورابط الأصل.</p><div class="gal">${all}</div><button class="btn ghost" id="bk">رجوع</button></div>`;
  wireHud(); el("#bk").onclick=()=>{SFX.tap();screenHome();};
}
function screenStickers(){
  const g=CH.map(c=>'<div class="stg '+(S.stk[c.id]?"":"off")+'" title="'+esc(c.title)+'">'+c.icon+'</div>').join("");
  app.innerHTML=`${hud()}<div class="card center"><h2>🎁 ألبوم الستيكرات</h2><p>جمعت <b>${Object.keys(S.stk).length}</b> من ${CH.length} ستيكر.</p><div class="stgrid">${g}</div><button class="btn ghost" id="bk">رجوع</button></div>`;
  wireHud(); el("#bk").onclick=()=>{SFX.tap();screenHome();};
}
function arDate(){ try{ var en=document.documentElement.dir==="ltr"; return new Date().toLocaleDateString(en?"en-GB":"ar-EG",{year:"numeric",month:"long",day:"numeric"}); }catch(e){ return ""; } }
function drawCert(name){
  const c=document.createElement("canvas"); c.width=1080; c.height=1350; const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,1350); g.addColorStop(0,"#fff3cf"); g.addColorStop(1,"#f6b469"); x.fillStyle=g; x.fillRect(0,0,1080,1350);
  x.strokeStyle="#0f7a4f"; x.lineWidth=14; x.strokeRect(36,36,1008,1278); x.strokeStyle="#f2b53a"; x.lineWidth=6; x.strokeRect(58,58,964,1234);
  x.direction="rtl"; x.textAlign="center"; x.fillStyle="#0a5c3b";
  const T_=(window.__T&&document.documentElement.dir==="ltr")?window.__T:function(t){return t};
  const fit=function(txt,w,size,maxW){ const t=T_(txt); x.font=(w?w+" ":"")+size+"px Tajawal,Cairo,Tahoma,sans-serif"; while(size>28 && x.measureText(t).width>maxW){ size-=2; x.font=(w?w+" ":"")+size+"px Tajawal,Cairo,Tahoma,sans-serif"; } return t; };
  x.fillText(fit("شهادة باني الاتحاد","bold",86,950),540,200);
  x.font="110px serif"; x.fillText("🦅",540,330);
  const fin=function(img){
    if(img){ const w=760,h=480; x.save(); x.beginPath(); x.rect(160,370,w,h); x.clip(); x.drawImage(img,0,Math.round(img.height*0.05),img.width,Math.round(img.width*480/760),160,370,w,h); x.restore(); x.strokeStyle="#f2b53a"; x.lineWidth=8; x.strokeRect(160,370,w,h); }
    x.fillStyle="#2a2118"; x.fillText(fit("تُمنح هذه الشهادة إلى البطل","",46,930),540,900);
    x.fillStyle="#c8102e"; x.font="bold 100px Tajawal,Cairo,Tahoma,sans-serif"; x.fillText(name||"البطل الصغير",540,1030,900);
    x.fillStyle="#2a2118"; x.font="42px Tajawal,Cairo,Tahoma,sans-serif"; x.fillText(fit("لإكماله رحلة «زايد.. باني الاتحاد»","",42,920),540,1110);
    x.fillText(fit("وجمع "+totalStars()+" نجمة و"+Object.keys(S.stk).length+" ستيكر","",42,920),540,1170);
    x.fillStyle="#7a6a55"; x.font="34px Tajawal,Cairo,Tahoma,sans-serif"; x.fillText(arDate(),540,1240);
    const cv=document.querySelector("#certc"); if(cv){ cv.width=c.width; cv.height=c.height; cv.getContext("2d").drawImage(c,0,0); }
    window.__cert=c;
  };
  const im=new Image(); im.onload=()=>fin(im); im.onerror=()=>fin(null); im.src=IMGS.zayed.f;
}
function screenCert(){
  app.innerHTML=`${hud()}<div class="card center"><h2>🏅 شهادتك</h2><canvas id="certc" class="certc" width="270" height="338"></canvas><input class="nameinp" id="nm" placeholder="اكتب اسمك" value="${esc(S.name||"")}" maxlength="24"><button class="btn gold" id="dl">حمّل الصورة</button><button class="btn ghost small" id="sh">شارك البطاقة</button><button class="btn ghost small" id="bk">رجوع</button></div>`;
  wireHud(); const nm=el("#nm"); const redraw=()=>drawCert(nm.value.trim()); redraw();
  nm.oninput=()=>{ S.name=nm.value.trim(); save(); redraw(); };
  const blob=cb=>{ if(window.__cert) window.__cert.toBlob(cb,"image/png"); };
  el("#dl").onclick=()=>{ SFX.tap(); blob(b=>{ const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="zayed-certificate.png"; a.click(); }); };
  el("#sh").onclick=()=>{ SFX.tap(); blob(async b=>{ const f=new File([b],"zayed-certificate.png",{type:"image/png"}); try{ if(navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f],title:"شهادة باني الاتحاد",text:"خلصت لعبة زايد.. باني الاتحاد!"}); return; } }catch(e){ if(e&&e.name==="AbortError") return; } const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="zayed-certificate.png"; a.click(); toast("اتحمّلت الصورة، ابعتها لأي حد"); }); };
  el("#bk").onclick=()=>{SFX.tap();screenHome();};
}

/* ---------- أزرار جديدة في الصفحة الرئيسية وخريطة الرحلة ---------- */
const _home=screenHome;
screenHome=function(){
  _home();
  const row=app.querySelector(".card .row"); if(!row) return;
  const mk=(txt,fn)=>{ const b=document.createElement("button"); b.className="btn ghost small"; b.textContent=txt; b.onclick=()=>{SFX.tap();fn();}; return b; };
  const r2=document.createElement("div"); r2.className="row"; r2.style.marginTop="8px";
  r2.appendChild(mk("📸 معرض الصور",screenGallery)); r2.appendChild(mk("🎁 الستيكرات",screenStickers));
  row.after(r2);
  const r3=document.createElement("div"); r3.className="row"; r3.style.marginTop="8px"; r3.appendChild(mk("🏅 الشهادة",screenCert)); r2.after(r3);
};
const _fin=screenFinale;
screenFinale=function(){ _fin(); const b=el("#againBtn"); if(b){ const c=document.createElement("button"); c.className="btn"; c.textContent="🏅 استلم شهادتك"; c.onclick=()=>{SFX.win();screenCert();}; b.before(c); } };

/* ---------- زر الاستماع (يشتغل لما ملفات الصوت تتضاف في audio/) ---------- */
let AUD=null;
(function(){ const s=document.createElement("script"); s.src="audmap.js"; s.onload=()=>{ AUD=window.AUDMAP||null; try{ const c=document.querySelector("#nextBtn"); if(c&&!document.querySelector(".pbtn")&&window.__curStory){ screenStory.apply(null,window.__curStory); } }catch(e){} }; document.head.appendChild(s); })();
let curAudio=null;
function loadAud(chunk){ return new Promise((res,rej)=>{ if(window.__chk&&window.__chk[chunk]) return res(); const s=document.createElement("script"); s.src="aud/aud/"+chunk; s.onload=()=>{ (window.__chk=window.__chk||{})[chunk]=1; res(); }; s.onerror=()=>rej(); document.head.appendChild(s); }); }
const _story=screenStory;
screenStory=function(i,step){
  _story(i,step); window.__curStory=[i,step];
  try{ if(curAudio){ curAudio.pause(); curAudio=null; } }catch(e){}
  const c=CH[i]; if(!c||!c.story||step>=c.story.length||!AUD) return;
  const id=c.id+"_"+step, chunk=AUD[id]; if(!chunk) return;
  const nb=el("#nextBtn"); if(!nb) return;
  const b=document.createElement("button"); b.type="button"; b.className="btn ghost"; b.style.marginBottom="8px"; b.textContent="🔊 اسمع الحكاية";
  b.onclick=()=>{
    try{ if(curAudio){ curAudio.pause(); curAudio=null; } }catch(e){}
    b.textContent="⏳ لحظة...";
    loadAud(chunk).then(()=>{ const a=new Audio(window.AUDB[id]); curAudio=a; a.onended=()=>{ b.textContent="🔊 اسمع تاني"; }; a.onerror=()=>{ b.textContent="🔊 اسمع الحكاية"; toast("الصوت مش متاح دلوقتي"); }; b.textContent="🔊 بيحكي... (اضغط للإيقاف)"; b.onclick=()=>{ if(curAudio&&!curAudio.paused){ curAudio.pause(); b.textContent="🔊 كمّل"; } else if(curAudio){ curAudio.play(); b.textContent="🔊 بيحكي..."; } }; return a.play(); }).catch(()=>{ b.textContent="🔊 اسمع الحكاية"; toast(window.__chk&&window.__chk[chunk]?"الصوت مش اشتغل، جرّب تاني":"محتاج إنترنت للمرة الأولى عشان يحمّل الصوت"); });
  };
  nb.before(b);
};

/* ---------- أوفلاين ---------- */
if("serviceWorker" in navigator && location.protocol==="https:"){ navigator.serviceWorker.register("sw.js").catch(()=>{}); }


/* ---------- الصوت: فك القفل على الموبايل + صوت أعلى + رسالة عند الكتم ---------- */
(function(){
  const _t=tone; tone=function(f,d,t,vol,dl){ return _t(f,d,t,Math.min(.5,(vol||.18)*2.4),dl); };
  let unl=false;
  function unlock(){
    try{ const c=ac(); if(c){ if(c.state==="suspended") c.resume(); if(!unl){ const b=c.createBuffer(1,1,22050), s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0); } } }catch(e){}
    if(unl) return; unl=true;
    try{ const n=2205, u=new Uint8Array(44+n); const dv=new DataView(u.buffer); const w=(o,s)=>{for(let k=0;k<s.length;k++)u[o+k]=s.charCodeAt(k);};
      w(0,"RIFF"); dv.setUint32(4,36+n,true); w(8,"WAVEfmt "); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,1,true); dv.setUint32(24,22050,true); dv.setUint32(28,22050,true); dv.setUint16(32,1,true); dv.setUint16(34,8,true); w(36,"data"); dv.setUint32(40,n,true); for(let k=0;k<n;k++)u[44+k]=128;
      const a=new Audio(URL.createObjectURL(new Blob([u],{type:"audio/wav"}))); a.loop=true; a.volume=0.01; a.play().catch(()=>{}); window.__sil=a; }catch(e){}
  }
  ["pointerdown","touchstart","touchend","click","keydown"].forEach(e=>addEventListener(e,unlock,{passive:true}));
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden){ try{ const c=ac(); if(c&&c.state==="suspended") c.resume(); }catch(e){} } });
  const _w=wireHud; wireHud=function(){ _w(); const m=el("#muteBtn"); if(m){ const o=m.onclick; m.onclick=function(){ o(); toast(S.muted?"🔇 الصوت مقفول":"🔊 الصوت شغال"); if(!S.muted){ SFX.good(); } }; } };
})();

/* ---------- أزرار تنقّل ثابتة: رجوع / التالي ---------- */
(function(){
  const st=document.createElement("style");
  st.textContent="#navbar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:rgba(255,250,240,.97);box-shadow:0 -4px 14px rgba(0,0,0,.18);z-index:60}#navbar button{flex:1;min-height:58px;font:inherit;font-size:19px;font-weight:800;border:0;border-radius:18px;background:#0f7a4f;color:#fff;box-shadow:0 4px 0 #0a5c3b;cursor:pointer;touch-action:manipulation}#navbar button:active{transform:translateY(3px);box-shadow:0 1px 0 #0a5c3b}#navbar button.off{opacity:.35;box-shadow:none}#navbar #navNext{background:#f2b53a;color:#2a2118;box-shadow:0 4px 0 #c8902a}body{padding-bottom:96px}#toast{bottom:100px !important}";
  document.head.appendChild(st);
  const bar=document.createElement("div"); bar.id="navbar";
  bar.innerHTML='<button id="navBack" type="button" aria-label="رجوع">➡ رجوع</button><button id="navHome" type="button" aria-label="القائمة الرئيسية">🏠</button><button id="navNext" type="button" aria-label="التالي">التالي ⬅</button>';
  document.body.appendChild(bar);
  const H=[]; let F=[]; let busy=false; const REG={};
  const same=(a,b)=>a.n===b.n&&JSON.stringify(a.a)===JSON.stringify(b.a);
  function wrap(name,orig,set){
    REG[name]=orig;
    set(function(){
      const a=[].slice.call(arguments);
      if(!busy){ const e={n:name,a:a}; const top=H[H.length-1];
        if(!(top&&same(top,e))){ if(name==="screenFact"&&top&&top.n==="startGame") H.pop(); H.push(e); F=[]; } }
      const r=orig.apply(null,a); upd(); return r;
    });
  }
  function run(e){ busy=true; try{ REG[e.n].apply(null,e.a); } finally{ busy=false; } upd(); }
  function nextTarget(){
    const top=H[H.length-1]; if(!top) return null;
    if(top.n==="screenStory") return ()=>screenStory(top.a[0],top.a[1]+1);
    if(top.n==="startGame") return null;
    let k;
    if(top.n==="screenFact") k=top.a[0]+1; else k=nextLevel();
    if(k<0||k>=CH.length) return ()=>screenFinale();
    return ()=>screenStory(k,0);
  }
  function upd(){
    const b=document.getElementById("navBack"), n=document.getElementById("navNext"); if(!b) return;
    b.classList.toggle("off",H.length<2);
    n.classList.toggle("off",!(F.length||nextTarget()));
  }
  document.getElementById("navBack").onclick=function(){ if(H.length<2) return; SFX.tap(); stopTimers(); const cur=H.pop(); F.push(cur); run(H[H.length-1]); };
  document.getElementById("navHome").onclick=function(){ SFX.tap(); try{stopTimers();}catch(e){} H.length=0; F=[]; const e={n:"screenHome",a:[]}; H.push(e); run(e); };
  document.getElementById("navNext").onclick=function(){
    SFX.tap();
    if(F.length){ const e=F.pop(); H.push(e); run(e); return; }
    const t=nextTarget(); if(t) t();
  };
  wrap("screenHome",screenHome,f=>{screenHome=f;});
  wrap("screenMap",screenMap,f=>{screenMap=f;});
  wrap("screenStory",screenStory,f=>{screenStory=f;});
  wrap("screenFact",screenFact,f=>{screenFact=f;});
  wrap("screenFinale",screenFinale,f=>{screenFinale=f;});
  wrap("screenSources",screenSources,f=>{screenSources=f;});
  wrap("startGame",startGame,f=>{startGame=f;});
  wrap("screenGallery",screenGallery,f=>{screenGallery=f;});
  wrap("screenStickers",screenStickers,f=>{screenStickers=f;});
  wrap("screenCert",screenCert,f=>{screenCert=f;});
  /* زر الرجوع القديم جوه الشاشات يرجع للشاشة اللي قبلها */
  document.addEventListener("click",function(ev){ const t=ev.target.closest&&ev.target.closest("#bk"); if(t){ ev.stopImmediatePropagation(); document.getElementById("navBack").click(); } },true);
  window.__nav={H:H,F:F};
})();

(function(){ var s=document.createElement("script"); s.src="en.js"; document.head.appendChild(s); })();
/* ---------- إعادة رسم الشاشة بعد التحميل ---------- */
screenHome();
})();
