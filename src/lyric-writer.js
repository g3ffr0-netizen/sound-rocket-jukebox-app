/**
 * Song Lab All-Ages Lyric & Songwriter:
 *  - Supports Serious / Real-Story songs, Anthemic Hooks, Rap/Drill Bars, Metal Anthems, Country Stories, AND Pub Roasts!
 *  - Works 100% offline with instant studio templates, or live Gemini 3.5 Flash Lite when an API key is saved on-device.
 */

export async function generateLyrics({ mode, subject, facts, style, mood = "Raw & Real", apiKey = "" }) {
  const cleanSubject = (subject || "Midnight Coast").trim();
  const list = (facts || "")
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const f1 = list[0] || "long road home";
  const f2 = list[1] || "neon lights";
  const f3 = list[2] || "never backing down";

  if (apiKey && apiKey.trim()) {
    const modeDesc =
      mode === "serious"
        ? "deep, authentic, emotionally real song (serious storytelling, zero cheese)"
        : mode === "anthem"
        ? "huge, catchy stadium/festival anthem hook"
        : mode === "bars"
        ? "sharp, rhythm-tight rap / drill / country-rap verse with strong cadence and internal rhymes"
        : mode === "metal"
        ? "heavy, powerful metal song with dramatic imagery and a crushing chorus"
        : mode === "country"
        ? "vivid country storytelling ballad"
        : "hilarious, light-hearted pub-singalong roast song";

    const prompt =
      `Write 3 distinct 4-line song options as a ${modeDesc} in the style of "${style}" with a "${mood}" tone. ` +
      `Topic / Subject: "${cleanSubject}". Weave in: ${list.join(", ") || f1}. ` +
      `Format strictly as:\n**Option 1**\n(4 singable rhyming lines)\n\n**Option 2**\n(4 lines)\n\n**Option 3**\n(4 lines)`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 560 },
      }),
    });
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
    const data = await resp.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  }

  if (mode === "serious") {
    return (
      `**Option 1 (${style} · ${mood})**\n` +
      `Carried the weight of ${cleanSubject} through the pouring rain\n` +
      `Every mile along ${f1} taught me how to stand through pain\n` +
      `When the ${f2} fade out and the quiet hits the floor\n` +
      `I'm still breathing, still standing — ${f3} once more\n\n` +
      `**Option 2 (Heartfelt Chorus)**\n` +
      `You don't see the scars behind the way we hold the line\n` +
      `Chasing ${cleanSubject} on a highway running out of time\n` +
      `From ${f1} to ${f2}, I gave it everything I own\n` +
      `Built a fire in the dark and found my own way home\n\n` +
      `**Option 3 (Acoustic / Stripped Bridge)**\n` +
      `No spotlight, no crowd, just the truth inside my chest\n` +
      `${cleanSubject} kept me fighting when I needed it the best\n` +
      `Through ${f1} and the noise, I kept my promise clear\n` +
      `Still here, still standing, with the ones I hold most dear`
    );
  }

  if (mode === "anthem") {
    return (
      `**Option 1 (Big Festival Hook · ${mood})**\n` +
      `Turn the speakers to the sky — ${cleanSubject} owns the night!\n` +
      `From ${f1} to the ${f2}, every shadow turns to light\n` +
      `Hands up high if you're ${f3} right here with me\n` +
      `One voice, one sound — loud enough to set us free!\n\n` +
      `**Option 2 (Crowd Singalong Chorus)**\n` +
      `Whoa-oh! Feel the bassline shaking under our feet\n` +
      `${cleanSubject} ringing out down every single street\n` +
      `We came from ${f1}, now we're lighting up the stage\n` +
      `Tonight belongs to us — go ahead and turn the page!\n\n` +
      `**Option 3 (Drop Build-Up)**\n` +
      `Count it down from four when the ${f2} start to glow\n` +
      `${cleanSubject} in the air — everybody let it go!\n` +
      `${f3} — we were never built to fade away\n` +
      `Remember how it felt when we owned today!`
    );
  }

  if (mode === "bars") {
    return (
      `**Option 1 (${style} Pocket · ${mood})**\n` +
      `Step in the booth when the 808 shakes the floor\n` +
      `${cleanSubject} in the pocket, kickin' down every door\n` +
      `Came from ${f1}, now we aim for the sky\n` +
      `Song Lab launchin' every time the drums fly\n\n` +
      `**Option 2 (Double-Time Flow)**\n` +
      `Count four beats 'til the sub hits deep\n` +
      `${f1} to ${f2}, never catch me asleep\n` +
      `Heavy on the cadence, clean on the hook\n` +
      `Every single bar hits like a chapter in the book\n\n` +
      `**Option 3 (Cross-Mash Hook)**\n` +
      `Turn the siren up, let the rhythm ring\n` +
      `${cleanSubject} on the mic, hear the whole room sing\n` +
      `From ${f2} straight to ${f3} tonight\n` +
      `Worlds colliding under neon light!`
    );
  }

  if (mode === "country") {
    return (
      `**Option 1 (${style} · ${mood})**\n` +
      `Dust on the dashboard driving down ${f1}\n` +
      `Thinking 'bout ${cleanSubject} under a southern sky\n` +
      `The radio plays soft past the ${f2} glow\n` +
      `Some roads break your heart, some teach you where to go\n\n` +
      `**Option 2 (Honky-Tonk Chorus)**\n` +
      `Pour another cold one and let the banjo ring\n` +
      `${cleanSubject} is the only song I know how to sing\n` +
      `From ${f1} all the way to ${f3}\n` +
      `Boots in the red dirt — still standing tall and free!\n\n` +
      `**Option 3 (Campfire Verse)**\n` +
      `Old guitar leaning by the back porch rail\n` +
      `${cleanSubject} written out in every gravel trail\n` +
      `Raise a glass to ${f2} and the mates who stayed true\n` +
      `Best nights of our lives under skies wide and blue`
    );
  }

  if (mode === "metal") {
    return (
      `**Option 1 (Heavy Breakdown · ${mood})**\n` +
      `RISE FROM THE ASHES OF ${cleanSubject.toUpperCase()} TONIGHT!\n` +
      `THROUGH ${f1.toUpperCase()} — STAND AND FIGHT!\n` +
      `DOUBLE KICKS THUNDER AS THE ${f2.toUpperCase()} COLLIDE!\n` +
      `${f3.toUpperCase()} — NOWHERE LEFT TO HIDE!\n\n` +
      `**Option 2 (Stadium Metal Chorus)**\n` +
      `Turn the amps to eleven, let the distortion roar\n` +
      `${cleanSubject} shaking concrete right beneath the floor\n` +
      `Throw your horns in the sky when you face ${f1}\n` +
      `Unbroken, untamed — louder than them all!\n\n` +
      `**Option 3 (Thrash Pit Chant)**\n` +
      `HEY! HEY! OPEN UP THE FLOOR!\n` +
      `${cleanSubject} — GIVE ME MORE!\n` +
      `Fast drums thunder, heavy guitars ignite\n` +
      `${f3} straight into the night!`
    );
  }

  // Pub Roast mode
  return (
    `**Option 1 (${style} — Big Pub Roast)**\n` +
    `Oh ${cleanSubject}, mate, you've done it again tonight\n` +
    `You ${f1} under the corner pub light\n` +
    `Everyone's laughing 'cause you ${f2}\n` +
    `Raise up a cold one — ${cleanSubject}'s buying the next round too!\n\n` +
    `**Option 2 (Cheeky Singalong)**\n` +
    `Look out everybody, here comes ${cleanSubject} through the door\n` +
    `Last time he ${f3} right across the dancefloor\n` +
    `He swore he was a legend when he ${f1}\n` +
    `Now the whole pub's singing 'til the morning sun!\n\n` +
    `**Option 3 (Pub Chant Finale)**\n` +
    `Hey ${cleanSubject}! Hey ${cleanSubject}! Don't hide behind the bar!\n` +
    `You ${f2} and you still think you're a star!\n` +
    `Clap your hands twice if you saw him ${f1}\n` +
    `Cheers to ${cleanSubject} — best disaster in town!`
  );
}

export function extractOptionLines(text, optionNum = 1) {
  const re = new RegExp(`(?:^|\\n)\\**Option\\s*${optionNum}[^\\n]*\\n([\\s\\S]*?)(?=\\n\\**Option\\s*[123]|$)`, "i");
  const m = (text || "").match(re);
  const block = m ? m[1] : text || "";
  return block
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, "").trim())
    .filter((l) => l && !/^option\s/i.test(l))
    .slice(0, 8)
    .join("\n");
}
