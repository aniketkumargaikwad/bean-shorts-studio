"""Owner's rule (said again 23 Dec 2026): in a Hindi script, a word that people say in English is WRITTEN IN ENGLISH LETTERS:
train, soldier, war, pen, signal. Not ट्रेन, सोल्जर, वॉर. The voice then says it the way a person does, and the subtitles show it so.

    problems(text)   English words written in Hindi letters -> what to write instead (score.py refuses such a script)
    heard(text)      the script as Whisper will write it (Hindi letters), only for matching word times; never shown or voiced
"""
import re, unicodedata

# English word: how it sounds in Hindi letters (first = usual spelling, the rest = other spellings that are refused too).
# Left out on purpose: spellings that are also Hindi words (बस, मेल, बार, गोल, सेट, पंप-like doubtful ones).
W = """
accident एक्सीडेंट|air एयर|airport एयरपोर्ट|alarm अलार्म|animal एनिमल|antenna एंटीना ऐन्टेना|army आर्मी|battery बैटरी|bike बाइक|board बोर्ड|boat बोट|body बॉडी|bolt बोल्ट|bottle बॉटल बोतल*|
box बॉक्स|brake ब्रेक|brakes ब्रेक्स|bridge ब्रिज|building बिल्डिंग|buildings बिल्डिंग्स|cable केबल|camera कैमरा|cancel कैंसिल|car कार|cement सीमेंट|center सेंटर|chair चेयर|chance चांस|change चेंज|check चेक|
clear क्लियर|coach कोच|coaches कोचेस|commander कमांडर|company कंपनी|computer कंप्यूटर|control कंट्रोल|cool कूल|cooler कूलर|copy कॉपी|crane क्रेन|crash क्रैश|cross क्रॉस|current करंट|danger डेंजर|
dam डैम|design डिज़ाइन|diesel डीज़ल|doctor डॉक्टर|door डोर|double डबल|driver ड्राइवर|duty ड्यूटी|electric इलेक्ट्रिक|emergency इमरजेंसी|engine इंजन|engineer इंजीनियर|engineers इंजीनियर्स|
experiment एक्सपेरिमेंट|factory फैक्ट्री|fail फेल|fan फैन|fast फास्ट|fire फायर|fit फिट|flight फ्लाइट|focus फोकस|formula फॉर्मूला|fridge फ्रिज|fuel फ्यूल|gas गैस|gate गेट|gear गियर|glass ग्लास|guard गार्ड|
half हाफ|heater हीटर|hero हीरो|history हिस्ट्री|horn हॉर्न|hospital हॉस्पिटल|hotel होटल|idea आइडिया|island आइलैंड|jungle जंगल*|key की*|late लेट|leak लीक|lever लीवर|lift लिफ्ट|light लाइट|lights लाइट्स|line लाइन|
list लिस्ट|load लोड|lock लॉक|machine मशीन|machines मशीनें मशीन्स|magnet मैग्नेट|manager मैनेजर|map मैप|master मास्टर|metal मेटल|meter मीटर|metro मेट्रो|minute मिनट|minutes मिनट्स|mission मिशन|mobile मोबाइल|
model मॉडल|motor मोटर|network नेटवर्क|news न्यूज़|normal नॉर्मल|note नोट|number नंबर|office ऑफिस|oil ऑयल|open ओपन|order ऑर्डर|oxygen ऑक्सीजन|paint पेंट|panic पैनिक|passenger पैसेंजर|passengers पैसेंजर्स|pen पेन|
petrol पेट्रोल|phone फोन|photo फोटो|photos फोटोज़|pilot पायलट|pipe पाइप|plan प्लान|plane प्लेन|plastic प्लास्टिक|platform प्लेटफॉर्म|plug प्लग|point पॉइंट|police पुलिस|port पोर्ट|power पावर|pressure प्रेशर|
problem प्रॉब्लम|project प्रोजेक्ट|proof प्रूफ|radio रेडियो|railway रेलवे|range रेंज|ready रेडी|record रिकॉर्ड|red रेड|report रिपोर्ट|risk रिस्क|road रोड|robot रोबोट|rocket रॉकेट|room रूम|rope रोप|rubber रबर|runway रनवे|
safe सेफ|safety सेफ्टी|satellite सैटेलाइट|school स्कूल|science साइंस|scientist साइंटिस्ट|scientists साइंटिस्ट्स|screen स्क्रीन|second सेकंड|seconds सेकंड्स|secret सीक्रेट|seat सीट|sensor सेंसर|ship शिप|shock शॉक|shop शॉप|
signal सिग्नल|signals सिग्नल्स|simple सिंपल|size साइज़|slow स्लो|smart स्मार्ट|soldier सोल्जर|space स्पेस|speed स्पीड|spring स्प्रिंग|staff स्टाफ|start स्टार्ट|station स्टेशन|steam स्टीम|steel स्टील|stop स्टॉप|story स्टोरी|
street स्ट्रीट|strong स्ट्रॉन्ग|structure स्ट्रक्चर|submarine सबमरीन|suitcase सूटकेस|super सुपर|surface सरफेस|surrender सरेंडर|switch स्विच|system सिस्टम|table टेबल|tank टैंक|tank टंकी*|team टीम|technology टेक्नोलॉजी|
temperature टेम्परेचर|tension टेंशन|test टेस्ट|ticket टिकट*|time टाइम|toilet टॉयलेट|ton टन|tower टावर|track ट्रैक|train ट्रेन|trains ट्रेनें ट्रेन्स ट्रेनों|truck ट्रक|tube ट्यूब|tunnel टनल|tunnels टनल्स|turbine टरबाइन|tyre टायर टायरों|
valve वाल्व|video वीडियो|wall वॉल|war वॉर|warning वार्निंग|watch वॉच|water वॉटर|wave वेव|waves वेव्स|weight वेट|wheel व्हील|wheels व्हील्स|window विंडो|wire वायर|world वर्ल्ड|zero ज़ीरो|apple एप्पल|space-program स्पेसप्रोग्राम|program प्रोग्राम|
airport एयरपोर्ट|astronaut एस्ट्रोनॉट|atmosphere एटमॉस्फियर|average एवरेज|bacteria बैक्टीरिया|bathroom बाथरूम|birthday बर्थडे|capacity कैपेसिटी|chemical केमिकल|class क्लास|climate क्लाइमेट|college कॉलेज|competition कॉम्पिटिशन|
customer कस्टमर|device डिवाइस|electricity इलेक्ट्रिसिटी|energy एनर्जी|exam एग्ज़ाम|experience एक्सपीरियंस|family फैमिली|famous फेमस|friction फ्रिक्शन|gift गिफ्ट|government गवर्नमेंट|gravity ग्रैविटी|helper हेल्पर|important इम्पॉर्टेंट|
infection इन्फेक्शन|invention इन्वेंशन|kitchen किचन|library लाइब्रेरी|liquid लिक्विड|maximum मैक्सिमम|message मैसेज|minimum मिनिमम|officer ऑफिसर|percent परसेंट|powerful पावरफुल|practice प्रैक्टिस|quality क्वालिटी|quantity क्वांटिटी|reaction रिएक्शन|
repair रिपेयर|rescue रेस्क्यू|result रिज़ल्ट|solution सॉल्यूशन|sound साउंड|special स्पेशल|student स्टूडेंट|students स्टूडेंट्स|successful सक्सेसफुल|teacher टीचर|theory थ्योरी|traffic ट्रैफिक|training ट्रेनिंग|university यूनिवर्सिटी|virus वायरस|weapon वेपन|winner विनर|saving सेविंग|degree डिग्री|
bye बाय|sorry सॉरी|please प्लीज़|thank-you थैंक्यू|normal नॉर्मल|perfect परफेक्ट|crazy क्रेज़ी|genius जीनियस|guarantee गारंटी|trick ट्रिक|last लास्ट|first फर्स्ट|next नेक्स्ट|full फुल|clean क्लीन|field फील्ड|ground ग्राउंड|x एक्स|lv एलवी|isro इसरो|sir सर*|lunch लंच|neighbour नेबर
"""
E2H, H2E = {}, {}
_n = lambda w: w.replace("़", "").replace("ँ", "ं").replace("ज़", "ज").replace("फ़", "फ")
for item in re.split(r"[|\n]", W):
    p = item.split()
    if len(p) < 2:
        continue
    E2H.setdefault(p[0], p[1].rstrip("*"))
    for h in p[1:]:
        if not h.endswith("*"):   # * = everyday Hindi too (टिकट, बोतल, जंगल): either spelling is fine
            H2E.setdefault(_n(h), p[0])
EDGE = "\"'“”‘’,.?!;:।…()-—"
LATIN = re.compile(r"[A-Za-z]")


def problems(text):
    """[(as written, write this instead)] for English words spelled in Hindi letters."""
    out = []
    for w in text.split():
        c = w.strip(EDGE)
        if _n(c) in H2E:
            out.append((c, H2E[_n(c)]))
    return out


def unknown(text, sounds=None):
    """English words with no known Hindi-letter sound: the writer adds them to the story's hi.sounds, so timing stays exact."""
    s = {k.lower() for k in (sounds or {})}
    return sorted({w.strip(EDGE) for w in text.split() if LATIN.search(w) and w.strip(EDGE).lower() not in E2H and w.strip(EDGE).lower() not in s})


def heard(text, sounds=None):
    """Same number of words, English ones as they sound in Hindi letters."""
    s = {k.lower(): v.replace(" ", "") for k, v in (sounds or {}).items()}
    def one(w):
        c = w.strip(EDGE); h = s.get(c.lower()) or E2H.get(c.lower())
        return w.replace(c, h) if c and LATIN.search(c) and h else w
    return " ".join(one(w) for w in text.split())


# ---- Owner's rule, said for the third time on 2 Jan 2027, for every Hindi channel: a word that people in India say in ENGLISH every day is said in English.
# "School", never "पाठशाला". english.py's first list is about the letters (ट्रेन -> train), this one about the choice of the word. A new script with one
# of these is refused (toonman/score.py, wb3d/score.py). Hindi words = what to say. Plural and oblique forms are made by _forms().
# Left out on purpose: Hindi words people do use every day (पानी, हवा, घर, सड़क, पुल, दवा, इलाज, आदमी, दुकान, वज़न) and words with a second meaning (जंग = rust).
SAY = """
पाठशाला विद्यालय = school|महाविद्यालय = college|विश्वविद्यालय = university|छात्र विद्यार्थी = student|अध्यापक शिक्षक = teacher|कक्षा = class|परीक्षा = exam|पुस्तकालय = library|पुस्तक = किताब|कलम क़लम = pen|
अस्पताल चिकित्सालय = hospital|चिकित्सक = doctor|जीवाणु = bacteria|विषाणु = virus|संक्रमण = infection|शरीर = body|मस्तिष्क = दिमाग|हृदय = दिल|औषधि = दवा|रक्त = ख़ून|
दुर्घटना = accident|यातायात = traffic|रेलगाड़ी = train|विमान वायुयान हवाई-जहाज़ = plane|हवाई-अड्डा = airport|पनडुब्बी = submarine|यात्री मुसाफ़िर = passenger|चालक = driver|वाहन = गाड़ी|इंधन ईंधन = fuel|सुरंग = tunnel|
अंतरिक्ष-यात्री = astronaut|अंतरिक्ष = space|उपग्रह = satellite|पृथ्वी = धरती|चंद्रमा = चाँद|सूर्य = सूरज|वैज्ञानिक = scientist|अभियंता = engineer|आविष्कार = invention या बनाया|यंत्र = machine|उपकरण = device|प्रणाली = system|
तकनीक = technology|संरचना = structure|सिद्धांत = theory|क्षमता = capacity|परीक्षण = test|संकेत = signal|संदेश = message|प्रतिशत फ़ीसदी = percent|दबाव = pressure|तापमान = temperature|गति रफ़्तार = speed|ऊर्जा = energy|विद्युत = electricity या बिजली|
ध्वनि = sound या आवाज़|प्रकाश = light|धातु = metal|सतह = surface|चुंबक = magnet|घर्षण = friction|गुरुत्वाकर्षण = gravity|वायुमंडल वातावरण = atmosphere|जलवायु = climate|रासायनिक रसायन = chemical|तरल = liquid|वायु = हवा|अग्नि = आग|भार = weight या वज़न|आकार = size|
इमारत = building|कार्यालय दफ़्तर = office|कारखाना कारख़ाना = factory|रसोई रसोईघर = kitchen|शौचालय = toilet|स्नानघर गुसलखाना = bathroom|मेज़ = table|दर्पण = शीशा|उपहार तोहफ़ा = gift|जन्मदिन = birthday|परिवार = family|मित्र = दोस्त|ग्राहक = customer|
सैनिक सिपाही = soldier|युद्ध = war|विश्व-युद्ध = world war|सेना = army|अधिकारी = officer|बचाव-दल = rescue team|सुरक्षा = safety|सुरक्षित = safe|आपातकाल आपातकालीन = emergency|मरम्मत = repair|नियंत्रण = control|निर्माण = बनाना|सहायक = helper|सहायता = मदद|
समस्या = problem|समाधान = solution|योजना = plan|विचार तरकीब = idea या trick|अनुभव = experience|परिणाम = result|प्रतिक्रिया = reaction|प्रतियोगिता = competition|विजेता = winner|असफल विफल = fail|सफल = successful|महत्वपूर्ण = important|प्रसिद्ध = famous|विशेष = special|
सामान्य = normal|अधिकतम = maximum|न्यूनतम = minimum|औसत = average|गुणवत्ता = quality|मात्रा = quantity|ताकतवर ताक़तवर शक्तिशाली = powerful|समाचार = news|कार्यक्रम = program|चित्र = photo|मूल्य = क़ीमत|अवकाश = छुट्टी|
परंतु किंतु = लेकिन|तथा एवं = और|यदि = अगर|अतः = इसलिए|केवल = सिर्फ़|आवश्यक = ज़रूरी|उपयोग = इस्तेमाल|प्रारंभ आरंभ = शुरू|समाप्त = ख़त्म|अत्यधिक अत्यंत = बहुत ज़्यादा|वर्ष = साल|सप्ताह = हफ़्ता|भोजन = खाना|विवाह = शादी|वस्त्र = कपड़े|स्थान = जगह|नगर = शहर|प्राचीन = पुराना|प्रयास = कोशिश|विशाल = बहुत बड़ा
"""
_flat = lambda w: unicodedata.normalize("NFD", w).replace("\u093c", "").replace("ँ", "ं")   # नुक़्ता and चंद्रबिंदु are written both ways


def _forms(w):
    out = {w, w + "ों", w + "ें"}
    if w.endswith("ा"): out |= {w[:-1] + "े", w[:-1] + "ों", w + "ओं", w + "एं"}
    if w.endswith("ी"): out |= {w[:-1] + "ियों", w[:-1] + "ियां"}
    if w.endswith("ु"): out |= {w + "ओं"}
    return out


_SAY = {_flat(f): en.strip() for row in re.split(r"[|\n]", SAY) if "=" in row for hi, en in [row.split("=")] for w in hi.split() for f in _forms(w.replace("-", " "))}
_SAID = re.compile(r"(?<![\u0900-\u0963\w])(" + "|".join(map(re.escape, sorted(_SAY, key=len, reverse=True))) + r")(?![\u0900-\u0963\w])")


def textbook(text):
    """[(Hindi word nobody says, what people say)], the longest phrase first: अंतरिक्ष यात्री is astronaut, not space + passenger."""
    return [(m.group(1), _SAY[m.group(1)]) for m in _SAID.finditer(_flat(text))]


def textbook_note(text):
    bad = dict(textbook(text))
    return "say it the way people do every day: " + ", ".join(f"{a} -> {b}" for a, b in bad.items()) if bad else ""
