# AI Awaaz: make the two test narrations in Studio (only if the API key doesn't work)

Lifetime plans have no API (it is a separate add-on from Rs 499/month), so if `AIAWAAZ_API_KEY` is refused,
make the two narrations by hand once. Everything after that (captions, pictures, music, effects, render) is automatic.

## For each of the 2 scripts below

1. Open https://app.aiawaaz.io and sign in.
2. In the left menu, choose **Text to Speech**. If the editor already has text, press **New audio** on Home first.
3. Click in the editor and paste the script text from below, exactly as it is (keep the words in square brackets: they are the emotion cues).
4. In the **Settings** panel on the right, press the **Voice** field. In the voice list's search box type `Bunty`.
   Pick **Bunty - Punchy, Crisp and Reel King** (ID `AIA-58TP-ZDZK-V752`) and press **Use Voice**.
5. **Model**: choose **AI Awaaz V2 (Studio)**. If V2 can't be picked with Bunty but **V3 (Expressive)** can, choose V3 and note it.
6. **Story Style**: leave empty (default). **Emotion**: leave empty (default). The cues in the text do this job.
7. **Speed**: 1.00x (double-click the slider to reset it).
8. **Language**: script 1 = **Hindi**, script 2 = **English (India)**.
9. **Volume**: Normal. **Number reading**: Auto. **Output quality**: the highest MP3 your plan allows.
10. Do not press **Auto-tag** (it would change the cues; the other voice gets the same cues).
11. Press **Generate speech**. When the audio appears, download it as **MP3**.
12. Save it as:
    - script 1: `C:\Users\Aniket\Personal projects\3DShortClips\tools\voices\compare_audio\hachiko_hi.mp3`
    - script 2: `C:\Users\Aniket\Personal projects\3DShortClips\tools\voices\compare_audio\emuwar.mp3`

Then tell Claude "AI Awaaz audio is in": it commits the two files and starts the render.

## Script 1: Hindi (927 characters)

```
[curious] एक कुत्ता लगभग दस साल तक, एक ही रेलवे स्टेशन पर इंतज़ार करता रहा। उसका नाम था हाचिको। उन्नीस सौ चौबीस में, टोक्यो के एक प्रोफेसर उसे घर ले आए। हर सुबह, हाचिको उन्हें शिबुया स्टेशन तक छोड़ने जाता। और हर शाम, वो उनकी ट्रेन के वक़्त वापस आ जाता। [sighing] लेकिन इक्कीस मई, उन्नीस सौ पच्चीस को, प्रोफेसर की दफ़्तर में मौत हो गई, और वो कभी घर नहीं लौटे। [whispering] हाचिको को ये पता नहीं था। तो उस शाम, वो स्टेशन गया, और इंतज़ार करने लगा। अगले दिन, वो फिर आया। और उसके अगले दिन भी। और उसके भी अगले दिन। बारिश, बर्फ़ और सालों तक, वो कभी नहीं रुका। उन्नीस सौ बत्तीस में, एक अख़बार ने उसकी कहानी छापी, और पूरा जापान उससे प्यार करने लगा। उन्नीस सौ चौंतीस में, उसकी कांसे की मूर्ति बनाई गई, और वो उसे देखने खुद आया। आठ मार्च, उन्नीस सौ पैंतीस को, हाचिको स्टेशन के पास मरा पाया गया। [sighing] लगभग दस साल का इंतज़ार। आज, उसकी मूर्ति शिबुया स्टेशन के बाहर खड़ी है, और लोग वहां रोज़ मिलते हैं। [whispering] इसे कहते हैं वफ़ादारी।
```

## Script 2: English (937 characters)

```
[excited] In nineteen thirty two, Australia declared war on birds. [sarcastic] And lost. After World War One, the government gave soldiers land in Western Australia to grow wheat. But then, twenty thousand emus showed up, and started eating everything. So the farmers begged for help, and the army sent machine guns. Major Meredith, two soldiers, two Lewis guns, and ten thousand bullets. Easy, right? [laughing softly] [whispering] But here's the weird part. The emus split into tiny groups, and ran at fifty kilometres an hour. On the very first ambush, the gun jammed. So they bolted a gun onto a truck, but the emus outran the truck. [laughing] After a month, they'd fired almost ten thousand bullets. That's about ten bullets for every emu. The Major said the birds could face machine guns with the invulnerability of tanks. So the army went home. And the emus? They kept eating the wheat. Australia lost a war, to birds. [laughing]
```
