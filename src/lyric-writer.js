/**
 * 2-in-1 All-Ages Lyric & Roast Writer:
 *  - Works 100% offline at a camping trip or country pub
 *  - Optional live Gemini 3.5 Flash Lite API key support (stored locally on-device only)
 */

export async function generateLyrics({ mode, subject, facts, style, apiKey = "" }) {
  const cleanSubject = (subject || "Dazza").trim();
  const list = (facts || "")
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const f1 = list[0] || "burnt the snags";
  const f2 = list[1] || "lost his thongs";
  const f3 = list[2] || "stole the mic";

  if (apiKey && apiKey.trim()) {
    const prompt =
      mode === "roast"
        ? `Write 3 hilarious, cheeky pub-singalong song options (4 rhyming lines each) roasting a mate named "${cleanSubject}" in style "${style}". Include: ${list.join(", ") || f1}. Format strictly as **Option 1**, **Option 2**, **Option 3**.`
        : mode === "bars"
        ? `Write 3 sharp, rhythm-tight 4-bar rap/drill/country-rap verse options in style "${style}" weaving in: ${cleanSubject}, ${list.join(", ") || f1}. Format strictly as **Option 1**, **Option 2**, **Option 3**.`
        : `Write 3 funny, catchy 4-line "${mode}" song options in style "${style}" featuring: ${cleanSubject}, ${list.join(", ") || f1}. Format strictly as **Option 1**, **Option 2**, **Option 3**.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 520 },
      }),
    });
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
    const data = await resp.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  }

  if (mode === "bars") {
    return (
      `**Option 1 (${style} Pocket)**\n` +
      `Step in the booth when the 808 shakes the floor\n` +
      `${cleanSubject} in the pocket, kickin' down every door\n` +
      `Came from ${f1}, now we aim for the sky\n` +
      `Sound Rocket launchin' every time the drums fly\n\n` +
      `**Option 2 (Double-Time Flow)**\n` +
      `Count four beats 'til the sub hits deep\n` +
      `${f1} to ${f2}, never catch me asleep\n` +
      `Heavy on the cadence, clean on the hook\n` +
      `Every single bar hits like a chapter in the book\n\n` +
      `**Option 3 (Cross-Mash Hook)**\n` +
      `Turn the siren up, let the cowbell ring\n` +
      `${cleanSubject} on the mic, hear the whole room sing\n` +
      `From ${f2} straight to ${f3} tonight\n` +
      `Two worlds colliding under neon light!`
    );
  }

  if (mode === "country") {
    return (
      `**Option 1 (Comedy Country Ballad)**\n` +
      `I lost my ${f1} on a dusty Friday night\n` +
      `Even ${cleanSubject}'s old dog couldn't hold back a tear in sight\n` +
      `The jukebox played slow right after ${f2}\n` +
      `Lord, why do all the good ones leave my ute in the dark!\n\n` +
      `**Option 2 (Honky-Tonk Roast)**\n` +
      `Yeehaw! ${cleanSubject} rolled up after ${f1}\n` +
      `Now the whole corner pub is having way too much fun\n` +
      `Pour another cold one when they mention ${f3}\n` +
      `Best worst night we ever had in our lives!\n\n` +
      `**Option 3 (Banjo Singalong)**\n` +
      `Boots on the bar and the twang turned loud\n` +
      `${cleanSubject} is a legend to the whole pub crowd\n` +
      `Clap your hands twice if you saw ${f2}\n` +
      `Raise 'em up high — we're singing 'til two!`
    );
  }

  if (mode === "metal") {
    return (
      `**Option 1 (Moshpit Breakdown Roast)**\n` +
      `OPEN UP THE PIT FOR ${cleanSubject.toUpperCase()} TONIGHT!\n` +
      `HE ${f1.toUpperCase()} UNDER THE STADIUM LIGHT!\n` +
      `DOUBLE KICKS SHAKING — ${f2.toUpperCase()} ON THE FLOOR!\n` +
      `DROP THE CHUG! BLEGH! GIVE ME MORE!\n\n` +
      `**Option 2 (Knotfest Anthemic Chorus)**\n` +
      `Turn the amps to eleven, let the distortion roar\n` +
      `${cleanSubject} just ${f1} and broke the front bar door\n` +
      `Throw your horns in the air when you hear ${f3}\n` +
      `Loudest heavy metal legend in the whole damn crowd!\n\n` +
      `**Option 3 (Thrash Pit Chant)**\n` +
      `HEY! HEY! ${cleanSubject} IN THE PIT!\n` +
      `${f2} — AND HE STILL WON'T QUIT!\n` +
      `Fast drums thunder, heavy guitars collide\n` +
      `Bang your head 'til morning — nowhere left to hide!`
    );
  }

  // Default: Roast Your Mate / Pub Singalong
  return (
    `**Option 1 (${style} — Big Pub Chorus)**\n` +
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
