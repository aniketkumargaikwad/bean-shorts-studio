"""Owner's rule (said again 23 Dec 2026): in a Hindi script, a word that people say in English is WRITTEN IN ENGLISH LETTERS:
train, soldier, war, pen, signal. Not ट्रेन, सोल्जर, वॉर. The voice then says it the way a person does, and the subtitles show it so.

    problems(text)   English words written in Hindi letters -> what to write instead (score.py refuses such a script)
    heard(text)      the script as Whisper will write it (Hindi letters), only for matching word times; never shown or voiced
"""
import re

# English word: how it sounds in Hindi letters (first = usual spelling, the rest = other spellings that are refused too).
# Left out on purpose: spellings that are also Hindi words (बस, मेल, बार, गोल, सेट, पंप-like doubtful ones).
W = """
accident एक्सीडेंट|air एयर|airport एयरपोर्ट|alarm अलार्म|animal एनिमल|antenna एंटीना ऐन्टेना|army आर्मी|battery बैटरी|bike बाइक|board बोर्ड|boat बोट|body बॉडी|bolt बोल्ट|bottle बॉटल बोतल*|
box बॉक्स|brake ब्रेक|brakes ब्रेक्स|bridge ब्रिज|building बिल्डिंग|cable केबल|camera कैमरा|cancel कैंसिल|car कार|cement सीमेंट|center सेंटर|chair चेयर|chance चांस|change चेंज|check चेक|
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
