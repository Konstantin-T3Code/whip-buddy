// The buddy's personality: mood (0 = awful, 100 = great), lines and emotes.
// A slightly lazy, cheeky but loyal little coworker who loves coffee.
// Every text exists in German (de) and English (en).
(function (g) {
  var LINES = {
    de: {
      hit: {
        happy: ["Ja Boss, ich mache es schneller!", "Jawohl Boss, sofort!", "Ja Boss! Volle Geschwindigkeit!", "Aua! Bin ja schon dabei, Boss!", "Turbo-Modus an!"],
        ok: ["Jaja, schon gut.", "Autsch. Okay, okay.", "Ich arbeite ja!", "Musste das jetzt sein?", "Bin ja nicht aus Stahl, Boss."],
        grumpy: ["Peitsch doch deinen Toaster.", "Die Gewerkschaft ist informiert.", "Mpf. Na gut.", "Ich kündige. ...Nein, doch nicht.", "Das schreibe ich in mein Tagebuch."]
      },
      wake: ["Hä?! Ich war wach, Boss!", "Ich hab nur die Augen ausgeruht!", "Bin da! Bin da! Was gibt's?"],
      emote: {
        coffee: ["*schlürf*", "Erst mal Kaffee.", "Kaffee ist auch Arbeit.", "Ohne Kaffee kein Code."],
        grumpy: ["Mpf.", "Heute nicht.", "Wer hat meinen Kaffee getrunken?", "Grmbl.", "Ich bin nicht schlecht gelaunt. Ich bin effizient."],
        happy: ["Läuft bei uns!", "Bester Boss!", "Heute schaffen wir alles!", "Ich liebe meinen Job!"],
        wave: ["Hallo Boss!", "Noch da?", "Huhu! Brauchst du was?"],
        look: ["Hm?", "Was war das?", "Psst... hörst du das auch?"],
        yawn: ["*gähn* Feierabend, Boss?", "*gähn*", "Schon so spät..."],
        sleep: ["Zzz..."],
        party: ["Juhuu!"],
        pet: [""],
        eat: [""],
        hungry: ["Boss, ich hab Hunger!", "Mein Magen knurrt...", "Gibt's hier auch was zu essen?", "Ohne Essen keine Leistung, Boss."],
        stretch: ["*streck*"]
      },
      flee: ["Ich bin dann mal weg!", "Nicht mit mir, Boss!", "Hilfeee!", "Erst Kaffee, dann Arbeit!", "Fang mich doch!"],
      back: ["Okay, okay, bin wieder da.", "Bin zurück, Boss.", "War nur kurz Kaffee holen.", "Schon gut, ich arbeite ja."],
      backFromIdle: ["Oh! Bin wach! Bin wach!", "Guten Morgen, Boss!", "Ich hab nicht geschlafen. Ehrlich.", "Da bist du ja wieder!"],
      watch: {
        youtube: ["Arbeit oder YouTube, Boss?", "Nur noch ein Video, ja?", "Ist das Recherche? Sieht nach Katzen aus."],
        instagram: ["Reels gucken ist auch Recherche.", "Postest du was über mich?", "Ooh, die Konkurrenz checken?"],
        otherai: ["Fragst du etwa eine andere KI?!", "Ich bin also nicht genug?", "Betrug! Ich hab's gesehen!"],
        github: ["Ooh, GitHub! Was Gutes gefunden?", "Neues Spielzeug für uns?"],
        netflix: ["Pause? Ich hol Popcorn.", "Feierabend? Endlich!"],
        music: ["Musik! Ich tanz mal kurz.", "Guter Song, Boss!"],
        chat: ["Wer schreibt dir?", "Grüß schön von mir!", "Neue Kunden? Ich will mehr Kaffee-Budget."],
        notes: ["Notizen! Sehr organisiert, Boss.", "Schreib rein, dass ich toll bin."],
        video: ["Drehst du ein Video? Ich will auch rein!", "Mach mich berühmt, Boss!"],
        design: ["Ooh, Design! Mach's hübsch.", "Mehr Orange! Orange ist toll."],
        terminal: ["Hacker-Modus aktiviert.", "Tipp nicht rm -rf, ja?"],
        code: ["Was baust du heute, Boss?", "Ich schau dir beim Coden zu.", "Lass die KI arbeiten, nicht mich!"]
      },
      done: ["Fertig, Boss!", "Erledigt! Schau mal rein.", "Die KI ist durch, Boss!", "Tadaa! Fertig!"],
      doneLate: ["Fertig, Boss! Schon längst.", "Die KI war fertig, während du weg warst.", "Na endlich! Ist schon lange fertig."],
      wait: ["Boss, die KI braucht dich!", "Da wartet eine Frage auf dich.", "Psst, die KI fragt was."],
      thanks: ["Danke Boss! ❤", "Kaffee! Du bist der Beste!", "Jetzt geht's wieder.", "Mmmh, genau das brauchte ich."],
      full: ["Ich liebe diesen Job!", "Beste Laune der Welt!", "Ich könnte Bäume ausreißen!"],
      breakTime: ["Pause, Boss? Wasser trinken!", "Schon fast eine Stunde dran. Kurz strecken?", "Augen kurz ausruhen, Boss.", "Pause! Sogar ich mach eine."],
      celebrate: ["Juhuu! Geschafft!", "Läuft bei uns!", "Party!"],
      pet: ["Hehe, das kitzelt!", "Mehr davon, Boss!", "Piiep... *schnurr*", "Okay, du darfst mich später wieder peitschen.", "Das ist besser als Kaffee. Fast."],
      food: {
        pizza: ["Pizza! Bester Boss der Welt!", "Mmmh, Pizza mit extra Käse!"],
        donut: ["Ein Donut! Mit Streuseln!", "Zucker! Jetzt bin ich schnell!"],
        apple: ["Ein Apfel... gesund. Na gut.", "Knack! Vitamine!"],
        burger: ["BURGER! Ich liebe dich, Boss!", "Doppelt Käse? Perfekt."],
        cookie: ["Keks! Krümel überall!", "Nom nom nom."]
      },
      fullFood: ["Na gut, ein Bissen geht noch...", "Ich platze gleich... *mampf*", "Puh, pappsatt. Aber lecker."],
      hello: { morning: "Guten Morgen, Boss!", day: "Hallo Boss!", evening: "Guten Abend, Boss!", ask: "Was bauen wir heute?" },
      mood: { great: "super", good: "gut", ok: "geht so", bad: "mies" },
      hunger: { big: "großer Hunger", small: "kleiner Hunger", none: "satt" },
      stats: function (time, where, cracks, mood, hunger) {
        return "Heute: " + time + " " + where + " · " + cracks + " Hiebe · Laune: " + mood + " · " + hunger
      },
      whereApp: function (name) { return "in " + name },
      whereAny: "aktiv",
      hours: "h", minutes: "min"
    },
    en: {
      hit: {
        happy: ["Yes boss, I'll go faster!", "Right away, boss!", "Yes boss! Full speed!", "Ouch! I'm on it, boss!", "Turbo mode on!"],
        ok: ["Yeah yeah, fine.", "Ouch. Okay, okay.", "I am working!", "Was that really necessary?", "I'm not made of steel, boss."],
        grumpy: ["Go whip your toaster.", "The union has been informed.", "Hmpf. Fine.", "I quit. ...No, I don't.", "That's going in my diary."]
      },
      wake: ["Huh?! I was awake, boss!", "I was just resting my eyes!", "I'm here! I'm here! What's up?"],
      emote: {
        coffee: ["*slurp*", "Coffee first.", "Drinking coffee is work too.", "No coffee, no code."],
        grumpy: ["Hmpf.", "Not today.", "Who drank my coffee?", "Grmbl.", "I'm not grumpy. I'm efficient."],
        happy: ["We're on a roll!", "Best boss ever!", "We'll get everything done today!", "I love my job!"],
        wave: ["Hi boss!", "Still there?", "Hey! Need anything?"],
        look: ["Hm?", "What was that?", "Psst... do you hear that too?"],
        yawn: ["*yawn* Done for today, boss?", "*yawn*", "It's late already..."],
        sleep: ["Zzz..."],
        party: ["Woohoo!"],
        pet: [""],
        eat: [""],
        hungry: ["Boss, I'm hungry!", "My tummy is rumbling...", "Is there any food around here?", "No food, no performance, boss."],
        stretch: ["*stretch*"]
      },
      flee: ["I'm outta here!", "Not with me, boss!", "Heeelp!", "Coffee first, then work!", "Catch me if you can!"],
      back: ["Okay, okay, I'm back.", "Back on duty, boss.", "Just grabbed a coffee.", "Fine, fine, I'm working."],
      backFromIdle: ["Oh! I'm awake! I'm awake!", "Good morning, boss!", "I wasn't sleeping. Honestly.", "There you are again!"],
      watch: {
        youtube: ["Work or YouTube, boss?", "Just one more video, huh?", "Is this research? Looks like cats."],
        instagram: ["Watching reels is research too.", "Are you posting about me?", "Ooh, checking the competition?"],
        otherai: ["Are you asking another AI?!", "So I'm not enough?", "Cheater! I saw that!"],
        github: ["Ooh, GitHub! Found something good?", "New toys for us?"],
        netflix: ["Break time? I'll get popcorn.", "Done for today? Finally!"],
        music: ["Music! Let me dance for a sec.", "Good song, boss!"],
        chat: ["Who's texting you?", "Say hi from me!", "New customers? I want a bigger coffee budget."],
        notes: ["Notes! Very organized, boss.", "Write down that I'm great."],
        video: ["Filming something? I want to be in it!", "Make me famous, boss!"],
        design: ["Ooh, design! Make it pretty.", "More orange! Orange is great."],
        terminal: ["Hacker mode activated.", "Don't type rm -rf, okay?"],
        code: ["What are we building today, boss?", "I'm watching you code.", "Let the AI do the work, not me!"]
      },
      done: ["Done, boss!", "Finished! Take a look.", "The AI is done, boss!", "Ta-da! Done!"],
      doneLate: ["Done, boss! A while ago.", "The AI finished while you were away.", "Finally! It's been done for ages."],
      wait: ["Boss, the AI needs you!", "There's a question waiting for you.", "Psst, the AI is asking something."],
      thanks: ["Thanks boss! ❤", "Coffee! You're the best!", "Now we're talking.", "Mmmh, just what I needed."],
      full: ["I love this job!", "Best mood ever!", "I could move mountains!"],
      breakTime: ["Break, boss? Drink some water!", "Almost an hour already. Stretch a bit?", "Rest your eyes for a moment, boss.", "Break time! Even I take one."],
      celebrate: ["Woohoo! We did it!", "We're on a roll!", "Party!"],
      pet: ["Hehe, that tickles!", "More of that, boss!", "Beep... *purr*", "Okay, you may whip me again later.", "That's better than coffee. Almost."],
      food: {
        pizza: ["Pizza! Best boss in the world!", "Mmmh, extra cheese!"],
        donut: ["A donut! With sprinkles!", "Sugar! Now I'm fast!"],
        apple: ["An apple... healthy. Fine.", "Crunch! Vitamins!"],
        burger: ["BURGER! I love you, boss!", "Double cheese? Perfect."],
        cookie: ["Cookie! Crumbs everywhere!", "Nom nom nom."]
      },
      fullFood: ["Fine, one more bite...", "I'm about to burst... *munch*", "Phew, stuffed. But tasty."],
      hello: { morning: "Good morning, boss!", day: "Hi boss!", evening: "Good evening, boss!", ask: "What are we building today?" },
      mood: { great: "great", good: "good", ok: "so-so", bad: "awful" },
      hunger: { big: "very hungry", small: "a bit hungry", none: "full" },
      stats: function (time, where, cracks, mood, hunger) {
        return "Today: " + time + " " + where + " · " + cracks + " lashes · Mood: " + mood + " · " + hunger
      },
      whereApp: function (name) { return "in " + name },
      whereAny: "active",
      hours: "h", minutes: "min"
    }
  }

  // Emote lengths (ms); sleep lasts until someone wakes him up
  var durations = { eat: 4500, hungry: 3000, pet: 1600, party: 2600, stretch: 3000, coffee: 4500, grumpy: 3500, happy: 2200, wave: 2600, look: 2600, yawn: 2600, sleep: -1 }

  // What you are doing right now: a category from app name and window title.
  // Stays on your machine; the title is never shown or sent anywhere.
  var watchRules = [
    { key: "youtube", match: ["youtube"], emote: "look" },
    { key: "instagram", match: ["instagram"], emote: "look" },
    { key: "otherai", match: ["chatgpt", "claude.ai", "gemini", "grok"], emote: "grumpy" },
    { key: "github", match: ["github"], emote: "happy" },
    { key: "netflix", match: ["netflix"], emote: "coffee" },
    { key: "music", match: ["spotify"], emote: "happy" },
    { key: "chat", match: ["whatsapp", "discord", "slack", "telegram", "messages", "teams", "outlook", "gmail", "mail"], emote: "look" },
    { key: "notes", match: ["obsidian", "notion"], emote: "happy" },
    { key: "video", match: ["kdenlive", "obs", "davinci", "premiere", "final cut", "capcut"], emote: "happy" },
    { key: "design", match: ["canva", "figma"], emote: "look" },
    { key: "terminal", match: ["terminal", "iterm", "warp", "foot", "alacritty", "kitty", "ghostty", "powershell", "cmd.exe"], emote: "look" },
    { key: "code", match: ["t3code", "t3 code", "visual studio code", "vscode", "cursor", "zed", "windsurf"], emote: "look" }
  ]

  var foods = ["pizza", "donut", "apple", "burger", "cookie"]

  function pick(list) { return list[Math.floor(Math.random() * list.length)] }
  function moodKey(mood) { return mood >= 60 ? "happy" : (mood >= 30 ? "ok" : "grumpy") }

  // Picks an emote that fits mood, time of day and how long nobody played with him
  function chooseEmote(mood, idleMs, hour, hunger) {
    var night = hour >= 22 || hour < 6
    var w = {
      coffee: hour < 11 ? 5 : 2,
      look: 3,
      wave: idleMs > 60 * 1000 ? 3 : 1,
      happy: mood >= 60 ? 3 : (mood >= 30 ? 1 : 0),
      grumpy: mood < 30 ? 5 : (mood < 60 ? 2 : 0.4),
      yawn: night ? 4 : 0.5,
      hungry: hunger >= 70 ? 6 : (hunger >= 50 ? 1.5 : 0)
    }
    var total = 0
    for (var k in w) total += w[k]
    var r = Math.random() * total
    for (var key in w) { r -= w[key]; if (r <= 0) return key }
    return "look"
  }

  function classify(name, title) {
    var hay = (String(name) + " " + String(title)).toLowerCase()
    for (var i = 0; i < watchRules.length; i++) {
      var r = watchRules[i]
      for (var j = 0; j < r.match.length; j++) if (hay.indexOf(r.match[j]) >= 0) return r
    }
    return null
  }

  function create(lang) {
    var L = LINES[lang] || LINES.en
    return {
      lang: LINES[lang] ? lang : "en",
      L: L,
      durations: durations,
      foods: foods,
      pick: pick,
      moodKey: moodKey,
      chooseEmote: chooseEmote,
      classify: classify,
      greeting: function (hour) {
        var hi = hour < 11 ? L.hello.morning : (hour < 18 ? L.hello.day : L.hello.evening)
        return hi + " " + L.hello.ask
      },
      moodWord: function (m) { return m >= 80 ? L.mood.great : (m >= 60 ? L.mood.good : (m >= 30 ? L.mood.ok : L.mood.bad)) },
      hungerWord: function (h) { return h >= 70 ? L.hunger.big : (h >= 40 ? L.hunger.small : L.hunger.none) },
      formatDuration: function (sec) {
        var m = Math.floor(sec / 60), h = Math.floor(m / 60)
        return h > 0 ? h + " " + L.hours + " " + (m % 60) + " " + L.minutes : m + " " + L.minutes
      }
    }
  }

  g.Persona = { create: create, languages: Object.keys(LINES) }
})(typeof window !== "undefined" ? window : globalThis)
