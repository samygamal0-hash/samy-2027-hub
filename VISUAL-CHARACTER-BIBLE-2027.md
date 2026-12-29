# SAMY 2027 — Locked Visual Character Bible

Version: 1.0  
Status: Active production rule  
Applies to: Every generated portrait, square visual, carousel image, cover, and thumbnail whose prompt is produced by the SAMY 2027 Studio.

## 1. Non-negotiable rule

The application assigns the lead character before the prompt reaches Gemini. Gemini must not select, randomize, replace, or reinterpret the assigned lead character. The assigned identity is repeated inside the generated prompt as a high-priority casting and continuity instruction.

The character is the visual protagonist only when a human subject is appropriate to the topic. A non-human metaphor or object-led scene is acceptable when it communicates the topic more clearly. If a person is shown, the assigned character must be the lead.

## 2. Approved recurring characters

### ADAM — SAMY-CHAR-ADAM-01
- Gender presentation: male.
- Apparent age: 29.
- Background: Arab.
- Skin: medium warm olive.
- Face: oval with a subtly defined jaw.
- Eyes: deep brown, almond-shaped.
- Eyebrows: straight, medium-thick, dark.
- Nose: straight, medium width.
- Hair: short black hair, soft natural wave, neat low taper.
- Facial hair: evenly trimmed short dark beard and moustache.
- Build: average-to-athletic.
- Styling: contemporary, modest, neutral clothing.
- Do not add tattoos, facial piercings, dramatic scars, or distinctive accessories.

### LINA — SAMY-CHAR-LINA-01
- Gender presentation: female.
- Apparent age: 28.
- Background: Arab.
- Skin: warm light-olive.
- Face: softly oval.
- Eyes: deep brown, almond-shaped.
- Eyebrows: naturally full and dark.
- Nose: straight, delicate-to-medium.
- Hair: dark brown, shoulder-length, soft natural waves, subtle side part.
- Build: average and natural.
- Styling: contemporary, modest, neutral clothing.
- Do not add tattoos, facial piercings, dramatic makeup, or distinctive accessories.

## 3. Deterministic assignment logic

- The application uses the selected content date, not Gemini's preference.
- For general topics, odd-numbered days of the year are assigned ADAM and even-numbered days are assigned LINA. This produces a 50/50 balance over a full 365-day year with one additional ADAM day.
- Explicitly women-specific topics are assigned LINA.
- Explicitly men-specific topics are assigned ADAM.
- The code does not infer gender from a diagnosis, emotion, relationship role, profession, or stereotype.
- The same selected character is used for portrait, square, and carousel prompt variants for that content day.

## 4. Continuity rules

Keep the same face geometry, eye shape and color, skin tone, hair style and color, facial-hair status, apparent age, and body proportions. Expression, pose, wardrobe color, camera angle, lighting, and setting may change. Identity-defining features must not.

Do not gender-swap, age-shift, ethnically recast, beautify into a different person, or create a look-alike substitute. Add secondary people only when the editorial concept genuinely requires interaction or a group. The assigned character remains the identifiable lead.

Do not associate mental-health conditions, vulnerability, strength, aggression, or recovery with one gender. Avoid stereotyped portrayals.

## 5. Required reference-image workflow

For the strongest face-level consistency, attach the approved ADAM or LINA reference image to Gemini whenever generating a new visual. If a carousel contains multiple images, reuse the same character reference across all slides.

Text descriptions alone cannot guarantee identical facial identity across independent image generations. If no approved reference image is attached, Gemini must follow the written specification, but exact face continuity cannot be guaranteed.

## 6. Visual identity remains fixed

The character lock does not replace the official SAMY 2027 brand system:
- Navy: #063B60
- Teal: #087F91
- Turquoise: #12B9BE
- Green accent: #24B96D
- Pale background: #F4FAFD
- Logo: exact original supplied logo, never redrawn or mirrored.
- Logo placement: upper-left from the viewer's perspective, within the established safe margin.
- Preserve natural skin tones and believable environments.

## 7. Quality-control checklist

Before accepting an image, verify:
1. Correct assigned character ID and gender.
2. Face, skin tone, hair, eyes, and facial-hair details match the reference.
3. Same lead identity across all slides for the day.
4. No stereotyped gender-role or mental-health depiction.
5. Topic is represented accurately and respectfully.
6. Official logo, palette, composition, and text rules remain intact.
7. If identity consistency is essential and the reference image was not attached, reject the claim that the face is guaranteed to match.
