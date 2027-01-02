/* Copy for the text pages. {{play:...}}, {{link:...}} and {{clues:...}} are filled in by build.mjs. */
const DATE = "31 December 2026", DATE_AR = "31 ديسمبر 2026";
/* The game keeps everything in local storage under keys that start with "fz". Two taps: ask, then delete. */
const WIPE = `<script>{const b=document.getElementById("wipe");let sure=false;b.onclick=()=>{if(!sure){sure=true;b.textContent=b.dataset.ask;return}try{Object.keys(localStorage).filter(k=>k.startsWith("fz")).forEach(k=>localStorage.removeItem(k));fetch("/api/logout",{method:"POST",headers:{"content-type":"application/json"},body:"{}"}).catch(()=>{})}catch(e){}b.textContent=b.dataset.done;b.disabled=true}}</script>`;

export const pages = (c) => {
const contact = c.email ? `<a href="mailto:${c.email}"><bdi>${c.email}</bdi></a>` : null;
return [
/* ---------- how to play ---------- */
{ id: "home", slug: "", nav: ["How to play", "طريقة اللعب"],
en: { title: "How to play Fawazeer: rules for all seven games", desc: "Rules, team sizes and scoring for Shout It Out, Gibberish, Solo, Quick Quiz, Board Battle, Rapid Fire and Hot Potato.", body: `
<h1>How to play Fawazeer</h1>
<p class="lead">One phone, laptop or TV screen is enough for the whole room. It’s free, you don’t need an account, and it works in English and Egyptian Arabic.</p>
<p><a class="btn" href="{{play:}}">Play now</a></p>
<h2>Which game should we start with?</h2>
<ul>
<li><strong>Alone, five minutes:</strong> the Daily 5.</li>
<li><strong>Two to four teams, loud room:</strong> Shout It Out.</li>
<li><strong>Two to four teams, full game night:</strong> Board Battle.</li>
<li><strong>Three to twelve people in a circle:</strong> Hot Potato.</li>
</ul>
<h2>The rules</h2>
<h3>Shout It Out</h3>
<p>A puzzle fills the screen with no choices to pick from. Shout the answer, tap the team that said it first, and let them type it in. A fast answer scores 3. The clue fills in as time runs, and each step costs a point. Try some <a href="{{link:novowels}}">No Vowels puzzles</a> first.</p>
<h3>Gibberish</h3>
<p>Read a nonsense phrase out loud until it turns into something you know. The person reading is usually the last to hear it. There are <a href="{{link:gibberish}}">samples and tips here</a>.</p>
<h3>Quick Quiz</h3>
<p>Teams take turns on multiple-choice questions, and the game keeps score. Three right in a row earns a bonus point.</p>
<h3>Board Battle</h3>
<p>Teams pick tiles worth 200, 400 or 600. A wrong answer lets another team steal. Each team has three lifelines: Double, 50:50 and Sabotage. Some tiles hide a wager, a free-for-all or a mystery box, and the last round lets everyone bet it all.</p>
<h3>Rapid Fire</h3>
<p>One team plays against the clock while the others watch. Wrong answers cost only time. The team with the most right answers wins.</p>
<h3>Hot Potato</h3>
<p>Whoever holds the phone must answer correctly to pass it on. The bomb goes off at a random moment, and the holder loses a life. The last player standing wins.</p>
<h3>Solo and the Daily 5</h3>
<p>Solo lets you play any single category or a mix, and saves your best score on your device. The Daily 5 gives everyone the same five puzzles each day, with a streak and a result you can share without spoiling the answers.</p>
<h2>Tips for a better night</h2>
<ul>
<li>Put the game on a TV or laptop when there are more than five of you.</li>
<li>Mix ages in each team, so nobody owns the old films or the video games.</li>
<li>Agree on one judge for “who shouted first” before you start.</li>
<li>Add the game to your home screen. After the first visit it also works without internet.</li>
</ul>` },
ar: { title: "إزاي تلعب فوازير: قواعد السبع ألعاب", desc: "قواعد وعدد لاعيبة ونقط كل لعبة في فوازير: قولها بسرعة، إنجليزي بالمصري، لوحدك، مسابقة سريعة، لوحة التحدي، أسئلة نار والقنبلة.", body: `
<h1>إزاي تلعب فوازير</h1>
<p class="lead">موبايل واحد أو لابتوب أو تليفزيون يكفي القعدة كلها. اللعبة ببلاش، ومش لازم حساب، وبالمصري والإنجليزي.</p>
<p><a class="btn" href="{{play:}}">العب دلوقتي</a></p>
<h2>نبدأ بأنهي لعبة؟</h2>
<ul>
<li><strong>لوحدك وعندك خمس دقايق:</strong> فزورة اليوم.</li>
<li><strong>من فريقين لأربعة والقعدة دوشة:</strong> قولها بسرعة.</li>
<li><strong>من فريقين لأربعة وسهرة كاملة:</strong> لوحة التحدي.</li>
<li><strong>من 3 لـ 12 قاعدين في دايرة:</strong> القنبلة.</li>
</ul>
<h2>القواعد</h2>
<h3>قولها بسرعة</h3>
<p>لغز بيملا الشاشة ومفيش اختيارات. قولوا الإجابة بصوت عالي، دوسوا على الفريق اللي قالها الأول، وبعدين يكتبها. الإجابة السريعة بـ 3 نقط، واللغز بيوضح مع الوقت وكل مرة بتقل نقطة. جرّبوا الأول <a href="{{link:novowels}}">ألغاز من غير نقط</a>.</p>
<h3>إنجليزي بالمصري</h3>
<p>كلام إنجليزي شكله غريب، لو قريته بصوت عالي هتلاقيه مصري. غالباً اللي بيقرا آخر واحد يفهم. <a href="{{link:gibberish}}">أمثلة ونصايح هنا</a>.</p>
<h3>مسابقة سريعة</h3>
<p>الفرق بتلعب بالدور على أسئلة باختيارات، واللعبة بتحسب النقط. 3 إجابات صح ورا بعض بنقطة زيادة.</p>
<h3>لوحة التحدي</h3>
<p>كل فريق يختار مربع بـ 200 أو 400 أو 600. لو غلط، فريق تاني يقدر يخطف السؤال. كل فريق معاه 3 وسايل مساعدة: دبل، و50:50، وتخريب. وفيه مربعات مستخبي فيها رهان أو سؤال للكل أو صندوق مفاجآت، والجولة الأخيرة ممكن تراهنوا فيها بكل حاجة.</p>
<h3>أسئلة نار</h3>
<p>فريق واحد بيلعب ضد الوقت والباقي بيتفرج. الغلط بيضيّع وقت بس. أكتر فريق جاوب صح يكسب.</p>
<h3>القنبلة</h3>
<p>اللي ماسك الموبايل لازم يجاوب صح عشان يعدّيه. القنبلة بتنفجر في وقت محدش عارفه، واللي ماسكها يخسر روح. آخر واحد صامد يكسب.</p>
<h3>لوحدك وفزورة اليوم</h3>
<p>في «لوحدك» تختار فئة واحدة أو خليط، وأحسن نتيجة بتتحفظ على جهازك. وفزورة اليوم 5 ألغاز هي هي لكل الناس، وليها سلسلة أيام ونتيجة تشاركها من غير ما تحرق الإجابات.</p>
<h2>نصايح لسهرة أحلى</h2>
<ul>
<li>لو أكتر من خمسة، شغّلوا اللعبة على تليفزيون أو لابتوب.</li>
<li>اخلطوا الأعمار في كل فريق، عشان محدش يحتكر الأفلام القديمة ولا ألعاب الفيديو.</li>
<li>اتفقوا على حكم واحد يقول مين جاوب الأول.</li>
<li>ضيفوا اللعبة على الشاشة الرئيسية. بعد أول مرة بتشتغل من غير نت.</li>
</ul>` } },

/* ---------- no vowels / dotless ---------- */
{ id: "novowels", slug: { en: "no-vowels", ar: "men-gheir-noqat" }, nav: ["No Vowels puzzles", "من غير نقط"],
en: { title: "No Vowels puzzles: guess the name without A, E, I, O, U", desc: "Free no-vowels puzzles with answers: movies, countries, food and more. Tips for solving them and how to play with friends.", body: `
<h1>No Vowels puzzles</h1>
<p class="lead">Take a name you know, remove every A, E, I, O and U, and see who can still read it. TTNC is Titanic. The rest get harder.</p>
<p><a class="btn" href="{{play:shout}}">Play No Vowels</a></p>
<h2>Try these</h2>
<p>Tap a clue to see the answer.</p>
<h3>Movies and TV</h3>
{{clues:en:novowels:mix:6}}
<h3>People and places</h3>
{{clues:en:novowels2:mix:6}}
<h3>Food, brands and animals</h3>
{{clues:en:novowels3:mix:6}}
<h2>How to solve them</h2>
<ol>
<li><strong>Say the consonants quickly.</strong> Your ear often fills the gaps before your eye does.</li>
<li><strong>Look for pairs.</strong> TH, SH, CH and double letters survive, and they narrow things down.</li>
<li><strong>Don’t trust the first letter.</strong> Words that start with a vowel lose it. GYPT is Egypt, and VTR is Avatar.</li>
<li><strong>Count the words.</strong> Easy clues keep their spaces. Hard ones can lose those too.</li>
</ol>
<h2>What about the letter Y?</h2>
<p>In Fawazeer, Y always stays. Only A, E, I, O and U are removed, so a clue with a Y in it is a gift.</p>
<h2>Playing with friends</h2>
<p>Choose Shout It Out, pick No Vowels, then a category or everything. Vowels come back in steps while the clock runs. Shouting early scores 3 points, and waiting for help scores less. If you prefer sounds to spelling, try <a href="{{link:gibberish}}">Gibberish</a>.</p>` },
ar: { title: "من غير نقط: خمّن الاسم من غير نقط الحروف", desc: "ألغاز كلمات عربي من غير نقط مع الإجابات: أفلام مصرية، بلاد ونجوم. إزاي تحلها وإزاي تلعبها مع صحابك.", body: `
<h1>من غير نقط</h1>
<p class="lead">خد اسم فيلم أو بلد تعرفه، شيل كل النقط، وشوف مين لسه يقدر يقراه.</p>
<p><a class="btn" href="{{play:shout}}">العب من غير نقط</a></p>
<h2>جرّب دول</h2>
<p>دوس على اللغز عشان تشوف الإجابة.</p>
<h3>أفلام ومسلسلات</h3>
{{clues:ar:nokat:mix:6}}
<h3>نجوم</h3>
{{clues:ar:nokat2:mix:5}}
<h3>بلاد وأكل وحاجات تانية</h3>
{{clues:ar:nokat3:mix:6}}
<h2>إزاي تحلها</h2>
<ol>
<li><strong>ابدأ بالحروف اللي مش بتتغير.</strong> الألف واللام والميم والكاف زي ما هم، وهم مفتاح الكلمة.</li>
<li><strong>السنّة الواحدة ليها خمس احتمالات.</strong> ممكن تبقى ب أو ت أو ث أو ن أو ي. جرّبهم بالترتيب.</li>
<li><strong>ح ممكن تبقى ج أو خ.</strong> وبنفس الفكرة: د وذ، ر وز، س وش، ص وض، ط وظ، ع وغ.</li>
<li><strong>بص على شكل الكلمة كله.</strong> ساعات بتعرف الكلمة من شكلها قبل ما تقرا الحروف.</li>
</ol>
<h2>العربي زمان كان كده فعلاً</h2>
<p>مخطوطات عربية قديمة كتير مكتوبة بنقط قليلة جداً أو من غير نقط خالص، والقارئ كان بيفهم من السياق. النقط انتشرت بعد كده عشان القراية تبقى أسهل.</p>
<h2>العبها مع صحابك</h2>
<p>اختار «قولها بسرعة» وبعدين «من غير نقط» والفئة اللي تعجبك. النقط بترجع على مراحل مع الوقت، فاللي يقولها بدري ياخد 3 نقط. ولو بتحب الألغاز بالصوت، جرّب <a href="{{link:gibberish}}">إنجليزي بالمصري</a>.</p>` } },

/* ---------- gibberish ---------- */
{ id: "gibberish", slug: { en: "gibberish", ar: "english-bel-masry" }, nav: ["Gibberish puzzles", "إنجليزي بالمصري"],
en: { title: "Guess the gibberish: free phrases with answers", desc: "Say the nonsense out loud and guess the movie, singer or phrase. Free gibberish puzzles with answers and tips for reading them.", body: `
<h1>Guess the gibberish</h1>
<p class="lead">“Hairy Pot Purr” means nothing until you say it out loud. Then it’s Harry Potter, and you can’t un-hear it.</p>
<p><a class="btn" href="{{play:gib}}">Play Gibberish</a></p>
<h2>Try these</h2>
<p>Read each one aloud, then tap it for the answer.</p>
{{clues:en:gibberish:mix:14}}
<h2>Why it’s hard to read and easy to hear</h2>
<p>When you read silently you look for meaning in each word, so “pot” makes you think of a pot. A listener hears one run of sounds with no spaces and matches it to something familiar. That is why the person holding the phone is often the last to get it.</p>
<h2>How to solve them</h2>
<ol>
<li><strong>Drop the spaces.</strong> Run the words together as if they were one.</li>
<li><strong>Change your speed.</strong> Too slow and it stays nonsense. Try it at normal talking speed.</li>
<li><strong>Move the stress.</strong> Lean on a different syllable each time.</li>
<li><strong>Swap readers.</strong> A different accent can crack it straight away.</li>
</ol>
<h2>Play it with a group</h2>
<p>One person reads and everyone else shouts. In the Arabic version the English words turn into Egyptian phrases, which is a good test for friends who speak both. If you’d rather look than listen, try <a href="{{link:novowels}}">No Vowels</a>.</p>` },
ar: { title: "إنجليزي بالمصري: اقراها بصوت عالي وخمّن", desc: "كلمات إنجليزي لو قريتها بصوت عالي تطلع مصري. ألغاز ببلاش مع الإجابات ونصايح للعبها مع الصحاب.", body: `
<h1>إنجليزي بالمصري</h1>
<p class="lead"><bdi>Yell Lab Bee Nah</bdi> ملهاش أي معنى بالإنجليزي. اقراها بصوت عالي: يلا بينا!</p>
<p><a class="btn" href="{{play:gib}}">العب إنجليزي بالمصري</a></p>
<h2>جرّب دول</h2>
<p>اقرا كل واحدة بصوت عالي، وبعدين دوس عليها تشوف الإجابة.</p>
{{clues:ar:gibberish:mix:14}}
<h2>ليه بتتسمع أسهل ما بتتقري؟</h2>
<p>لما بتقرا في سرّك، عينك بتدوّر على معنى كل كلمة إنجليزي لوحدها. اللي بيسمع بيوصله صوت واحد ورا بعضه من غير مسافات، فبيربطه بجملة يعرفها. عشان كده اللي ماسك الموبايل غالباً آخر واحد يفهم.</p>
<h2>إزاي تحلها</h2>
<ol>
<li><strong>انسى المسافات.</strong> اقرا الكلمات كأنها كلمة واحدة.</li>
<li><strong>غيّر السرعة.</strong> لو بطيء أوي هتفضل كلام فاضي. اقراها بسرعة الكلام العادي.</li>
<li><strong>اقراها بلهجة مصرية.</strong> سيبك من النطق الإنجليزي المظبوط.</li>
<li><strong>بدّلوا اللي بيقرا.</strong> صوت تاني ممكن يحلها على طول.</li>
</ol>
<h2>العبوها في القعدة</h2>
<p>واحد يقرا والباقي يقول الإجابة بصوت عالي. حلوة مع الصحاب اللي بيتكلموا اللغتين. ولو بتحبوا الألغاز بالعين، جرّبوا <a href="{{link:novowels}}">من غير نقط</a>.</p>` } },

/* ---------- riddles ---------- */
{ id: "riddles", slug: { en: "riddles", ar: "fawazeer-w-amthal" }, nav: ["Riddles", "فوازير وأمثال"],
en: { title: "Riddles with answers for game night", desc: "Short riddles with answers, sorted from easy to hard, plus what the word fawazeer means and how to run a riddle round.", body: `
<h1>Riddles with answers</h1>
<p class="lead">Short ones you can read out at a table. They start easy and stop being easy.</p>
<p><a class="btn" href="{{play:solo}}">Play more in the game</a></p>
<h2>Warm-up</h2>
{{clues:en:riddles:1:6}}
<h2>Trickier</h2>
{{clues:en:riddles:2:6}}
<h2>Hard</h2>
{{clues:en:riddles:3:5}}
<h2>What does “fawazeer” mean?</h2>
<p>Fawazeer (فوازير) is the Egyptian Arabic word for riddles. The singular is fazoura. For many Egyptians it also brings back Ramadan evenings, when families watched riddle shows on television after iftar, with stars such as Nelly and Sherihan. The game borrows the name and that feeling of a whole room guessing together.</p>
<h2>How to run a riddle round</h2>
<ul>
<li>Read the riddle twice, then stay quiet for ten seconds.</li>
<li>Take one answer per team, so nobody lists every noun they know.</li>
<li>Give a hint for half the points if everyone is stuck.</li>
<li>Stop at about ten. Riddles are better short.</li>
</ul>` },
ar: { title: "فوازير وأمثال مصرية مع الإجابات", desc: "فوازير مصرية سهلة وصعبة مع الحل، وكمّل المثل الشعبي. للعيلة والصحاب وسهرات رمضان.", body: `
<h1>فوازير وأمثال مع الإجابات</h1>
<p class="lead">فوازير قصيرة تتقال على السفرة أو في القعدة. بتبدأ سهلة، وبعدين لأ.</p>
<p><a class="btn" href="{{play:solo}}">العب أكتر في اللعبة</a></p>
<h2>فوازير سهلة</h2>
{{clues:ar:fawazeer:1:5}}
<h2>فوازير متوسطة</h2>
{{clues:ar:fawazeer:2:7}}
<h2>فوازير صعبة</h2>
{{clues:ar:fawazeer:3:5}}
<h2>كمّل المثل</h2>
{{clues:ar:amthal:mix:8}}
<h2>الفوازير ورمضان</h2>
<p>الفزورة في مصر مرتبطة برمضان عند ناس كتير: لمّة العيلة بعد الفطار قدام فوازير التليفزيون مع نجوم زي نيللي وشريهان، وكل واحد بيقول إجابة. اللعبة واخدة اسمها من هنا، ومن إحساس إن البيت كله بيخمّن مع بعض.</p>
<h2>إزاي تعمل جولة فوازير</h2>
<ul>
<li>اقرا الفزورة مرتين، وبعدين اسكت عشر ثواني.</li>
<li>إجابة واحدة لكل فريق، عشان محدش يقول كل اللي في دماغه.</li>
<li>لو كله وقف، ادّي تلميح بنص النقط.</li>
<li>كفاية عشرة في الجولة. الفوازير حلاوتها في قصرها.</li>
</ul>` } },

/* ---------- about ---------- */
{ id: "about", slug: "about", nav: ["About", "عن اللعبة"],
en: { title: "About Fawazeer", desc: "Who makes Fawazeer, what is in it and how to report a mistake.", body: `
<h1>About Fawazeer</h1>
<p>Fawazeer is a free party trivia and puzzle game made in Cairo by Omar Tamer, a computer science graduate and developer.</p>
<p>The Arabic side isn’t a translation of the English one. It has its own Egyptian packs: dotless film titles, English phrases that sound Egyptian, proverbs, old songs and local football.</p>
<h2>What’s in it</h2>
<p>More than 9,000 questions and puzzles, seven games and a daily puzzle. You don’t need an account. <a href="{{link:home}}">The rules are here</a>.</p>
<h2>Found a wrong answer?</h2>
<p>With this many questions, some will be wrong or out of date. <a href="{{link:contact}}">Send the question and the right answer</a>, with a source if you have one.</p>
<h2>Names and trademarks</h2>
<p>Film, series, brand and team names appear only as quiz content and belong to their owners. Fawazeer isn’t connected to them or endorsed by them.</p>` },
ar: { title: "عن فوازير", desc: "مين عامل لعبة فوازير، وفيها إيه، وإزاي تبلّغ عن غلطة.", body: `
<h1>عن فوازير</h1>
<p>فوازير لعبة أسئلة وألغاز ببلاش للقعدات، عاملها في القاهرة عمر تامر، خريج علوم حاسب ومبرمج.</p>
<p>الجزء العربي مش ترجمة للإنجليزي. ليه باكات مصرية خاصة بيه: أسامي أفلام من غير نقط، وإنجليزي بيتقري مصري، وأمثال، وأغاني زمان، وكورة.</p>
<h2>فيها إيه؟</h2>
<p>أكتر من 9000 سؤال ولغز، وسبع ألعاب، وفزورة كل يوم. ومن غير حساب. <a href="{{link:home}}">القواعد هنا</a>.</p>
<h2>لقيت إجابة غلط؟</h2>
<p>مع العدد ده أكيد فيه أسئلة غلط أو قديمة. <a href="{{link:contact}}">ابعت السؤال والإجابة الصح</a>، ومعاهم مصدر لو عندك.</p>
<h2>الأسامي والعلامات التجارية</h2>
<p>أسامي الأفلام والمسلسلات والماركات والفرق موجودة في الأسئلة بس، وملك أصحابها. فوازير مش تابعة ليهم ولا برعايتهم.</p>` } },

/* ---------- contact ---------- */
{ id: "contact", slug: "contact", nav: ["Contact", "اتصل بينا"],
en: { title: "Contact Fawazeer", desc: "Report a wrong question, suggest a pack or report a problem.", body: `
<h1>Contact</h1>
<p class="lead">${contact ? `Email ${contact}, in Arabic or English.` : `Write to us on the <a href="${c.issues}">Fawazeer message board on GitHub</a>, in Arabic or English. Messages there are public, so leave out private details.`}</p>
<h2>Wrong question or answer</h2>
<p>Send the question text, or a screenshot, and what the answer should be.</p>
<h2>Something is broken</h2>
<p>Say which game you were playing, which phone or browser you use, and what happened just before.</p>
<h2>Pack ideas</h2>
<p>Name a topic and add three example questions. That makes it much easier to tell whether it would work.</p>` },
ar: { title: "اتصل بفوازير", desc: "بلّغ عن سؤال غلط، اقترح باكة، أو قول لنا على مشكلة.", body: `
<h1>اتصل بينا</h1>
<p class="lead">${contact ? `ابعت على ${contact} بالعربي أو الإنجليزي.` : `اكتب لنا على <a href="${c.issues}">صفحة رسايل فوازير على GitHub</a> بالعربي أو الإنجليزي. الرسايل هناك عامة، فبلاش تكتب بيانات خاصة.`}</p>
<h2>سؤال أو إجابة غلط</h2>
<p>ابعت نص السؤال أو صورة للشاشة، والإجابة الصح.</p>
<h2>فيه حاجة مش شغالة</h2>
<p>قول كنت في أنهي لعبة، وعلى أنهي موبايل أو متصفح، وحصل إيه قبلها على طول.</p>
<h2>أفكار باكات</h2>
<p>اكتب الموضوع ومعاه 3 أسئلة كمثال. ده بيسهّل أوي نعرف هينفع ولا لأ.</p>` } },

/* ---------- privacy ---------- */
{ id: "privacy", slug: "privacy", nav: ["Privacy", "الخصوصية"],
en: { title: "Privacy policy", desc: "What Fawazeer stores on your device, which other companies are involved, and how advertising cookies work.", body: `
<h1>Privacy policy</h1>
<p>Last updated: ${DATE}. Fawazeer is run by Omar Tamer in Cairo, Egypt.</p>
<h2>In short</h2>
${c.accounts ? `<p>You can play everything without an account. Fawazeer never asks for your phone number or real name${c.signin ? ", and an email is optional" : " or email"}. Without an account, names, scores and settings stay in your browser.</p>` : `<p>There are no accounts. Fawazeer doesn’t ask for your email or phone number. Names, scores and settings stay in your browser.</p>`}
<h2>What is stored on your device</h2>
<p>The game uses your browser’s local storage to remember your language, settings, player and team names, best scores, daily streak and which questions you’ve seen. It also saves a copy of the game so it works offline. ${c.accounts ? "Without an account, this data isn’t sent to us." : "This data isn’t sent to us."} Clearing the site’s data in your browser deletes it.</p>
<p><button class="btn" id="wipe" type="button" data-ask="Delete names, scores and streak from this device?" data-done="Deleted from this device.">Delete my data now</button></p>
${WIPE}
${c.accounts ? `<h2>If you create an account</h2>
<p>An account is optional. We store, in a database hosted by Cloudflare:</p>
<ul>
<li>the player name you choose, and when the account was made</li>
${c.signin ? `<li>your email, if you sign in with it or with Google. We use it only to let you in. Nobody else sees it, and we don’t send ads</li>
` : ""}<li>scrambled versions of your password and recovery code, so we can check them but can’t read them</li>
<li>your daily results and how long they took, your streak, your best scores, and the groups you are in</li>
</ul>
<p>Your player name and daily scores appear on the public leaderboard. Don’t use your full name. People in your groups can see whether you played. A cookie keeps you signed in for up to 180 days and does nothing else. To stop abuse, we count sign-up and sign-in attempts for a short time against a scrambled form of the IP address.</p>
<p>To delete all of it, open My account in the game and choose Delete account. It is removed from the database right away. Cloudflare’s automatic backups expire within 30 days.</p>
<p>Under 13? Ask a parent before you create an account.</p>
` : ""}<h2>Other companies involved</h2>
<ul>
<li><strong>Hosting.</strong> The company that hosts the site receives your IP address and browser details, as every website’s host does, and may log them for security.</li>
${/e/.test(c.signin || "") ? `<li><strong>Email service.</strong> When you ask for a sign-in code, the company that sends our email receives your address.</li>
` : ""}${/g/.test(c.signin || "") ? `<li><strong>Google sign-in.</strong> If you choose Continue with Google, Google tells us your email address and nothing else from your account.</li>
` : ""}<li><strong>Daily reminder.</strong> If you tap it, your own calendar app opens with the event filled in. We don’t see it.</li>
${c.live ? `<li><strong>Daily notification.</strong> If you turn it on, we keep the address your browser gives us for notifications, the hour you picked, your time zone and language. It isn’t linked to your account. The notification travels through your browser’s own service (Google, Apple, Mozilla or Microsoft) and carries no text. Turn it off in the game and the address is deleted.</li>
` : ""}${c.accounts ? `<li><strong>Questions you write.</strong> If you send us a question, we keep it with its answers and the name you typed, if any. It isn’t linked to your account. If we approve it, everyone who plays can see it with that name. If we turn it down, we delete the text. To have yours removed, <a href="{{link:contact}}">tell us</a>.</li>
` : ""}${c.live ? `<li><strong>Live rooms.</strong> The name you type, your answers and your score go through our server at Cloudflare while the room is open, and everyone in the room sees them. They are deleted when the room closes, at most half an hour after the last move.</li>
` : ""}<li><strong>Challenges.</strong> A challenge link holds the puzzles, your score and the name you typed, so whoever has the link can see them. That part of the link is never sent to our server.</li>${c.cloudflareAnalyticsToken ? `
<li><strong>Cloudflare Web Analytics.</strong> This counts visits, page speed, and how many games are started, finished and shared. It uses no cookies, and we can’t see who played or what they answered.</li>` : ""}
</ul>
<h2>Advertising</h2>
<p>${c.adsensePublisherId ? "This site shows, or is being set up to show, ads from Google." : "Fawazeer doesn’t show ads today. We plan to add ads from Google AdSense to keep the game free. When we do, the following applies."}</p>
<ul>
<li>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites.</li>
<li>Google’s advertising cookies let it and its partners serve ads to you based on your visits to this site and other sites.</li>
<li>You can turn off personalised ads in <a href="https://adssettings.google.com/">Google’s Ads Settings</a>, or for other vendors at <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</li>
<li>Google explains <a href="https://policies.google.com/technologies/partner-sites">how it uses information from sites that use its services</a>.</li>
</ul>
<p>Where the law requires consent for these cookies, you’ll be asked first.</p>
<h2>Children</h2>
<p>Fawazeer is made for a general audience and isn’t aimed at children under 13. We don’t knowingly collect personal information from children.</p>
<h2>When you write to us</h2>
<p>We use your message only to reply and fix the problem. You can ask us to delete it.</p>
<h2>Questions and changes</h2>
<p>Use the <a href="{{link:contact}}">contact page</a>. If this policy changes, the date at the top changes too.</p>` },
ar: { title: "سياسة الخصوصية", desc: "فوازير بتحفظ إيه على جهازك، ومين الشركات التانية، وإزاي بتشتغل كوكيز الإعلانات.", body: `
<h1>سياسة الخصوصية</h1>
<p>آخر تحديث: ${DATE_AR}. فوازير بيديرها عمر تامر في القاهرة، مصر.</p>
<h2>باختصار</h2>
${c.accounts ? `<p>تقدر تلعب كل حاجة من غير حساب. فوازير عمرها ما بتطلب رقمك ولا اسمك الحقيقي${c.signin ? "، والإيميل اختياري" : " ولا إيميلك"}. من غير حساب، الأسامي والنتايج والإعدادات بتفضل في المتصفح بتاعك.</p>` : `<p>مفيش حسابات. فوازير مش بتطلب إيميلك ولا رقمك. الأسامي والنتايج والإعدادات بتفضل في المتصفح بتاعك.</p>`}
<h2>إيه اللي بيتحفظ على جهازك</h2>
<p>اللعبة بتستخدم التخزين المحلي في المتصفح عشان تفتكر اللغة والإعدادات وأسامي اللعيبة والفرق وأحسن نتايج وسلسلة فزورة اليوم والأسئلة اللي شفتها. وبتحفظ نسخة من اللعبة عشان تشتغل من غير نت. ${c.accounts ? "من غير حساب، " : ""}البيانات دي مش بتتبعت لينا، ولو مسحت بيانات الموقع من المتصفح بتتمسح.</p>
<p><button class="btn" id="wipe" type="button" data-ask="نمسح الأسامي والنتايج والسلسلة من الجهاز ده؟" data-done="اتمسحت من الجهاز ده.">امسح بياناتي دلوقتي</button></p>
${WIPE}
${c.accounts ? `<h2>لو عملت حساب</h2>
<p>الحساب اختياري. بنحفظ في قاعدة بيانات عند Cloudflare:</p>
<ul>
<li>اسم اللاعب اللي اخترته، وإمتى اتعمل الحساب</li>
${c.signin ? `<li>إيميلك، لو دخلت بيه أو بـGoogle. بنستخدمه عشان تدخل على حسابك وبس. محدش تاني بيشوفه، ومش بنبعت إعلانات</li>
` : ""}<li>كلمة السر وكود الرجوع بشكل متشفّر، نقدر نتأكد منهم بس منقدرش نقراهم</li>
<li>نتايجك في فزورة اليوم وخدت وقت قد إيه، والسلسلة، وأحسن نتايجك، والشلل اللي إنت فيها</li>
</ul>
<p>اسم اللاعب ونتايج فزورة اليوم بيظهروا في الترتيب قدام الكل، فمتكتبش اسمك بالكامل. اللي معاك في الشلة بيشوفوا لعبت ولا لأ. فيه كوكي واحدة بتخليك داخل على حسابك لحد 180 يوم ومش بتعمل حاجة تانية. وعشان نمنع إساءة الاستخدام، بنعدّ محاولات التسجيل والدخول لوقت قصير على شكل متشفّر من عنوان IP.</p>
<p>عشان تمسح كل ده، افتح «حسابي» في اللعبة واختار «امسح الحساب». بيتمسح من قاعدة البيانات على طول، والنسخ الاحتياطية عند Cloudflare بتنتهي في خلال 30 يوم.</p>
<p>أقل من 13 سنة؟ اسأل حد من أهلك قبل ما تعمل حساب.</p>
` : ""}<h2>شركات تانية</h2>
<ul>
<li><strong>الاستضافة.</strong> الشركة اللي مستضيفة الموقع بيوصلها عنوان IP وبيانات المتصفح، زي أي موقع، وممكن تسجلها للحماية.</li>
${/e/.test(c.signin || "") ? `<li><strong>خدمة الإيميل.</strong> لما تطلب كود دخول، الشركة اللي بتبعت الإيميلات بيوصلها عنوانك.</li>
` : ""}${/g/.test(c.signin || "") ? `<li><strong>الدخول بـGoogle.</strong> لو اخترت «كمّل بحساب Google»، جوجل بتقولنا إيميلك بس، ومفيش حاجة تانية من حسابك.</li>
` : ""}<li><strong>التذكير اليومي.</strong> لو دوست عليه، تطبيق التقويم بتاعك بيفتح والميعاد مكتوب جاهز. إحنا مش بنشوفه.</li>
${c.live ? `<li><strong>الإشعار اليومي.</strong> لو شغّلته، بنحتفظ بالعنوان اللي المتصفح بيديهولنا للإشعارات، والساعة اللي اخترتها، وتوقيت بلدك واللغة. ومش مربوط بحسابك. الإشعار بيعدّي على خدمة المتصفح نفسه (Google أو Apple أو Mozilla أو Microsoft) ومفيهوش أي كلام. لما تقفله من اللعبة العنوان بيتمسح.</li>
` : ""}${c.accounts ? `<li><strong>الأسئلة اللي بتكتبها.</strong> لو بعتلنا سؤال، بنحتفظ بيه بإجاباته وبالاسم اللي كتبته لو كتبت اسم. مش بنربطه بحسابك. لو وافقنا عليه، كل اللي بيلعب بيشوفه ومعاه الاسم ده. لو رفضناه، بنمسح النص. لو عايز تشيل سؤالك، <a href="{{link:contact}}">قولنا</a>.</li>
` : ""}${c.live ? `<li><strong>أوض اللايف.</strong> الاسم اللي بتكتبه وإجاباتك ونقطك بيعدّوا على السيرفر بتاعنا عند Cloudflare طول ما الأوضة مفتوحة، واللي في الأوضة بيشوفوهم. بيتمسحوا لما الأوضة تقفل، بحد أقصى نص ساعة بعد آخر حركة.</li>
` : ""}<li><strong>التحدّيات.</strong> لينك التحدّي فيه الألغاز ونتيجتك والاسم اللي كتبته، فأي حد معاه اللينك يقدر يشوفهم. الجزء ده من اللينك عمره ما بيتبعت للسيرفر بتاعنا.</li>${c.cloudflareAnalyticsToken ? `
<li><strong>Cloudflare Web Analytics.</strong> بتعد الزيارات وسرعة الصفحات، وكام لعبة بدأت وخلصت واتشاركت. من غير كوكيز، ومش بنعرف مين لعب ولا جاوب إيه.</li>` : ""}
</ul>
<h2>الإعلانات</h2>
<p>${c.adsensePublisherId ? "الموقع بيعرض، أو بيتجهز إنه يعرض، إعلانات من Google." : "فوازير مفيهاش إعلانات دلوقتي. ناويين نضيف إعلانات Google AdSense عشان اللعبة تفضل ببلاش. لما ده يحصل، الكلام ده هيتطبق."}</p>
<ul>
<li>شركات تانية، منها Google، بتستخدم كوكيز عشان تعرض إعلانات على أساس زياراتك السابقة للموقع ده أو لمواقع تانية.</li>
<li>كوكيز الإعلانات بتخلي Google وشركاءها يعرضولك إعلانات على أساس زياراتك للموقع ده ومواقع غيره.</li>
<li>تقدر تقفل الإعلانات المخصصة من <a href="https://adssettings.google.com/">إعدادات إعلانات Google</a>، أو للشركات التانية من <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</li>
<li>Google شارحة <a href="https://policies.google.com/technologies/partner-sites">إزاي بتستخدم المعلومات من المواقع اللي بتستخدم خدماتها</a>.</li>
</ul>
<p>لو القانون عندك بيطلب موافقتك على الكوكيز دي، هنسألك الأول.</p>
<h2>الأطفال</h2>
<p>فوازير معمولة لكل الناس ومش موجهة لأطفال أقل من 13 سنة. مش بنجمع بيانات شخصية من أطفال بعلمنا.</p>
<h2>لما تكتب لنا</h2>
<p>بنستخدم رسالتك عشان نرد ونصلح المشكلة بس. وتقدر تطلب نمسحها.</p>
<h2>أسئلة وتغييرات</h2>
<p>استخدم <a href="{{link:contact}}">صفحة الاتصال</a>. لو السياسة اتغيرت، التاريخ اللي فوق بيتغير.</p>` } },
];
};
