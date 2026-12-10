"""Make Hindi narration sound like real everyday speech (Hinglish), not textbook Hindi.

People in India say "submarine", "pressure", "tunnel", "plane", "scientist", not "पनडुब्बी",
"दबाव", "सुरंग", "विमान", "वैज्ञानिक". This swaps formal/Sanskritised words for the English or
everyday word people actually use, written in Devanagari so the Hindi voice (Madhur) pronounces it
naturally and the Devanagari captions still read cleanly.

Usage:
  python tools/hinglish.py <episode_dir>          # rewrite script.json in place, print changes
  python tools/hinglish.py <episode_dir> --check  # only list what would change (exit 1 if any)

tools/tts.py runs this automatically for every Hindi script (opt out with "hinglish": false in
script.json). It rewrites lines, shot anchors, cues, caption_replace keys and on-screen text
together so timings and anchors stay in sync. Captions in Roman script (captions_roman) are not
touched: a warning is printed so the author can update them too.
"""
import json, os, re, sys

# formal word -> what people actually say. Keep entries whole words; add inflected forms separately.
# Leave out words with a second everyday meaning (जल = "burn", प्रयोग = "use") and adjectives whose
# replacement changes gender agreement (विशाल चट्टान -> बड़ी, not बड़ा).
SWAP = {
    # tech / science nouns
    "पनडुब्बी": "सबमरीन", "पनडुब्बियां": "सबमरीन", "पनडुब्बियों": "सबमरीनों",
    "धातु": "मेटल", "सतह": "सरफेस", "दबाव": "प्रेशर", "तापमान": "टेम्परेचर", "गति": "स्पीड",
    "ऊर्जा": "एनर्जी", "विद्युत": "इलेक्ट्रिसिटी", "ध्वनि": "साउंड", "प्रकाश": "लाइट",
    "वैज्ञानिक": "साइंटिस्ट", "वैज्ञानिकों": "साइंटिस्ट्स", "अभियंता": "इंजीनियर", "अभियंताओं": "इंजीनियर्स",
    "यंत्र": "मशीन", "उपकरण": "डिवाइस", "प्रणाली": "सिस्टम", "तकनीक": "टेक्नीक",
    "संरचना": "स्ट्रक्चर", "सिद्धांत": "थ्योरी", "क्षमता": "कैपेसिटी", "परीक्षण": "टेस्ट",
    "उपग्रह": "सैटेलाइट", "अंतरिक्ष": "स्पेस", "अंतरिक्ष यात्री": "एस्ट्रोनॉट", "संकेत": "सिग्नल",
    "संदेश": "मैसेज", "प्रतिशत": "परसेंट", "हुक्म": "कमांड",
    # places / transport
    "सुरंग": "टनल", "सुरंगें": "टनल्स", "सुरंगों": "टनल्स", "विमान": "प्लेन", "वायुयान": "प्लेन",
    "हवाई जहाज़": "प्लेन", "हवाई जहाज": "प्लेन", "रेलगाड़ी": "ट्रेन",
    "इमारत": "बिल्डिंग", "इमारतें": "बिल्डिंग्स", "इमारतों": "बिल्डिंग्स", "चालक": "ड्राइवर", "यात्री": "पैसेंजर", "यात्रियों": "पैसेंजर्स", "महासागर": "समुद्र", "नगर": "शहर",
    # people / events
    "बचाव दल": "रेस्क्यू टीम", "बचाव": "रेस्क्यू", "दुर्घटना": "एक्सीडेंट", "सुरक्षा": "सेफ्टी",
    "सुरक्षित": "सेफ", "समस्या": "प्रॉब्लम", "समाधान": "सॉल्यूशन",
    # adjectives
    "ताकतवर": "पावरफुल", "शक्तिशाली": "पावरफुल", "अत्यधिक": "बहुत ज़्यादा",
    # textbook connectors -> spoken ones
    "परंतु": "लेकिन", "किंतु": "लेकिन", "तथा": "और", "एवं": "और", "यदि": "अगर", "अतः": "इसलिए",
    "केवल": "सिर्फ", "वास्तव में": "असल में", "आवश्यक": "ज़रूरी", "उपयोग": "इस्तेमाल",
    "प्रारंभ": "शुरू", "समाप्त": "खत्म", "सूर्य": "सूरज", "चंद्रमा": "चांद", "विश्व युद्ध": "वर्ल्ड वॉर",
    "पृथ्वी": "धरती", "वायु": "हवा",
}

_DEV = "ऀ-ॣ०-ॿ"  # Devanagari letters and marks, but not the danda (।) or ॥
# longest first so "अंतरिक्ष यात्री" wins over "अंतरिक्ष"
_PAT = re.compile(r"(?<![%s\w])(%s)(?![%s\w])" % (_DEV, "|".join(re.escape(k) for k in sorted(SWAP, key=len, reverse=True)), _DEV))


def fix(text):
    return _PAT.sub(lambda m: SWAP[m.group(1)], text)


def apply(spec):
    """Rewrite a Hindi script dict in place. Returns a list of (old, new) line pairs that changed."""
    changed = []
    lines = spec.get("lines", [])
    for i, l in enumerate(lines):
        n = fix(l)
        if n != l: changed.append((l, n)); lines[i] = n
    for sh in spec.get("shots", []):
        if "at" in sh: sh["at"] = fix(sh["at"])
    if isinstance(spec.get("cues"), dict):
        spec["cues"] = {k: fix(v) for k, v in spec["cues"].items()}
    if isinstance(spec.get("text"), dict):
        spec["text"] = {k: fix(v) for k, v in spec["text"].items()}
    if isinstance(spec.get("caption_replace"), dict):
        spec["caption_replace"] = {fix(k): v for k, v in spec["caption_replace"].items()}
    if isinstance(spec.get("keywords"), list):
        spec["keywords"] = [fix(k) for k in spec["keywords"]]
    return changed


def main(ep, check=False):
    path = os.path.join(ep, "script.json")
    spec = json.load(open(path, encoding="utf-8"))
    if spec.get("lang") != "hi":
        return 0
    changed = apply(spec)
    for old, new in changed:
        print(f"hinglish: {old}\n       -> {new}")
    if changed and spec.get("captions_roman"):
        print("hinglish: WARNING captions_roman not updated; make the Roman lines match the new wording")
    if changed and not check:
        json.dump(spec, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return len(changed)


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    n = main(sys.argv[1], "--check" in sys.argv)
    sys.exit(1 if ("--check" in sys.argv and n) else 0)
