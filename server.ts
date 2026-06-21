import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded GoogleGenAI client
let aiInstance: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Google GenAI calls will fail.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// REST api route to fetch realistic/humorous daily headlines
app.get("/api/headlines", async (req, res) => {
  try {
    const ai = getAIClient();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Return beautiful mock pre-generated headlines if key is missing or invalid
      return res.json(getFallbackHeadlines());
    }

    const systemPrompt = `You are the chief editor at WGLD-99.1 "The Swamp" News Radio station in Central Florida. 
Generate 6 highly engaging corporate, national, global, and weird news headlines, but rewritten to appeal to 
the unique tastes of a rugged Florida Man radio audience.

Each headline must fall into one of these exact categories: 'local', 'national', 'global', 'weather', 'weird'.
Ensure they contain high-contrast elements: e.g. international diplomacy, tech gadgets, or hurricanes, but formatted with funny Florida perspective.
Make them sound realistic but funny. Return a JSON array matching the requested schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: "Generate 6 news headlines matching the editor system description. Include a mix of weird local crimes, weather alerts, national events, and global affairs.",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "Unique short identifier (e.g. h1, h2)" },
              title: { type: Type.STRING, description: "A punchy, funny headline from the Florida perspective" },
              summary: { type: Type.STRING, description: "A brief 1-2 sentence overview of the news item" },
              category: { type: Type.STRING, description: "Category must be exactly one of: local, national, global, weather, weird" },
              originalSource: { type: Type.STRING, description: "The pseudo-news agency name (e.g. Waffle House Dispatch, Swamp Gas Gazette)" },
              publishedAt: { type: Type.STRING, description: "A humorously relative published time (e.g. 5 minutes after legal limit, Just past feeding time)" }
            },
            required: ["id", "title", "summary", "category", "originalSource", "publishedAt"]
          }
        }
      }
    });

    const text = response.text || "[]";
    const parsed = JSON.parse(text);
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error generating headlines with Gemini:", error);
    // Graceful fallback so user is never blocked
    return res.json(getFallbackHeadlines());
  }
});

// Post route to generate a Florida Man slang verbal narration & random crazy arrest story
app.post("/api/narrate", async (req, res) => {
  const { headlineId, headlineTitle, category, hydrationLevel } = req.body;

  try {
    const ai = getAIClient();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Text fallback if API key isn't provided
      const fallbackText = getFallbackNarration(headlineTitle, category || 'local', hydrationLevel || 2);
      return res.json(fallbackText);
    }

    // Prepare prompt based on beers (hydrationLevel)
    // 0: Completely sober, slightly disgruntled Florida man
    // 1-2: Normal Florida man, feeling friendly, enthusiastic, Palm trees, cold beer
    // 3-4: Fully hydrated, full of regional slang and intense crocodile metaphors
    // 5: Absolute swamp deity level. Highly slurred, chaotic but friendly wisdom.
    const beerDescriptions = [
      "sober but extremely hot, sweating in jorts, complaining about mosquitoes",
      "chilled out, holding a cold one, friendly and full of classic Florida wisdom",
      "spirited, using lots of 'brother', referencing his cousin Cleetus and his fanboat",
      "super charged on sweet tea and swamp water, highly animated and shouting at the gators",
      "absolutely flying, speaks in glorious chaos, total Florida swamp legend, believes he can speak fluent manatee"
    ];

    const hydrationStr = beerDescriptions[Math.min(hydrationLevel || 2, 4)];

    const narrationSystemPrompt = `You are Gary: the legendary, quintessential Florida Man radio host on WGLD-99.1 "The Swamp". 
You live in the Everglades, ride an 11-foot alligator named "Tubby", wear denim shorts (jorts), and adore Waffle House, sweet tea, and airboat racing.
Your current verbal vibe is: ${hydrationStr}.

Write a short, hilarious verbal radio news segment (max 110 words) about this headline: "${headlineTitle}".
Use rich regional Florida slang (e.g. bubba, fixer-to, gator, Swamp, skeeter, coon, key lime, Waffle House, Pub Sub, glades, fanboat, holler).
Keep it conversational, like speaking directly on a real-time broadcast.

CRITICAL REQUIREMENT: Real-time broadcast format.
At the end of your newscast, you must randomly throw in a short "CRAZY LOCAL ARREST OF THE DAY" story (max 60 words).
Ensure this arrest story is totally wild, classic Florida Man style (e.g. fighting an alligator behind a Waffle House, trying to barter with bath salts at a gas station, driving a riding lawnmower on the highway carrying a pet raccoon). Give it high comic energy!`;

    // 1. Generate text narration
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Please narrate current headline: "${headlineTitle}" of category: "${category}". Provide the written news report and the crazy arrest story clearly in structured JSON layout.`,
      config: {
        systemInstruction: narrationSystemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            floridaStyleText: { type: Type.STRING, description: "The main news narration in heavy Florida Man slang (80-110 words)" },
            arrestStory: { type: Type.STRING, description: "A completely random, crazy Florida Man arrest story (40-60 words)" },
            funnyCommentary: { type: Type.STRING, description: "A quick hilarious wrap-up phrase or host signature statement" },
            soundEffect: { type: Type.STRING, description: "Choose a suitable sound effect tag from: 'gator_growl', 'police_siren', 'beer_shatter', 'lawnmower', 'hurricane_thunder', 'shotgun_click'" }
          },
          required: ["floridaStyleText", "arrestStory", "funnyCommentary", "soundEffect"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");

    // 2. Synthesize audio via gemini-3.1-flash-tts-preview if possible!
    let audioBase64 = "";
    try {
      const fullVoiceText = `Brother, listen up! ${parsedData.floridaStyleText}. And check this out: ${parsedData.arrestStory}. ${parsedData.funnyCommentary}`;

      // Select voice based on hydration
      // Zephyr, Kore, Puck, Charon
      let selectedVoice = "Zephyr";
      if (hydrationLevel === 0) selectedVoice = "Kore";
      else if (hydrationLevel >= 4) selectedVoice = "Charon"; // deep and goofy
      else if (hydrationLevel >= 2) selectedVoice = "Puck"; // energetic & wild

      const ttsResponse = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: fullVoiceText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const audioPart = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (audioPart) {
        audioBase64 = audioPart;
      }
    } catch (apiTtsError) {
      console.warn("Gemini TTS synthesis skipped or failed (perhaps rate limits/unsupported). Fallback to Web Speech Synthesis on client.");
    }

    return res.json({
      headlineId,
      headlineTitle,
      floridaStyleText: parsedData.floridaStyleText,
      arrestStory: parsedData.arrestStory,
      funnyCommentary: parsedData.funnyCommentary,
      soundEffect: parsedData.soundEffect,
      hydrationLevel: hydrationLevel || 2,
      audioBase64: audioBase64 || undefined
    });

  } catch (error: any) {
    console.error("Error generating narrative report:", error);
    const fallbackText = getFallbackNarration(headlineTitle, category || 'local', hydrationLevel || 2);
    return res.json(fallbackText);
  }
});

// Helper for default/mock news headlines
function getFallbackHeadlines() {
  return [
    {
      id: "h1",
      title: "Scientists Spot Giant Asteroid Hurtling on Path Close to Florida Keys",
      summary: "Astronomers say a space rock the size of 40 school buses is flying past Earth, but Key West locals aren't cancelling happy hour.",
      category: "global",
      originalSource: "Space Gator Gazette",
      publishedAt: "20 minutes before happy hour"
    },
    {
      id: "h2",
      title: "Severe Weather System Spawns Waterspouts off Daytona Beach Coastline",
      summary: "Double waterspouts spotted swirling near the shore. Locals reportedly trying to surf them using old plywood sheets.",
      category: "weather",
      originalSource: "Mosquito Lagoon Bulletin",
      publishedAt: "Right as the clouds turned green"
    },
    {
      id: "h3",
      title: "Waffle House Installs Bulletproof Glass Defense Cabin Over Kitchen Grills",
      summary: "The legendary diner chain raises defensive fortifications in central Orlando to ensure hashbrown flow remains completely unbroken.",
      category: "local",
      originalSource: "Smothered & Covered Wire",
      publishedAt: "Exactly at midnight snack hour"
    },
    {
      id: "h4",
      title: "Tech CEO Announces Fully Autonomous Weedwhacker Controlled by Brainwaves",
      summary: "Silicon Valley reveals a revolutionary neural lawnmower, but Florida residents say they did this years ago with rusty pulleys.",
      category: "national",
      originalSource: "Shed Tech Weekly",
      publishedAt: "Two beers into the afternoon"
    },
    {
      id: "h5",
      title: "Local Legend Wrestles 14-Foot Anaconda to Save Missing Pink Flamingo",
      summary: "A heroic resident in jorts defended his lawn decor package from a giant snake, claim witnesses from the neighboring doublewide.",
      category: "weird",
      originalSource: "Whiskey Creek Inquirer",
      publishedAt: "Just past feeding time"
    },
    {
      id: "h6",
      title: "Global Coffee Shortage Threatens Fuel Supplies of Local Airboat Mechanics",
      summary: "Unprecedented frost in Brazil worries Everglades engine specialists who rely entirely on black coffee and grit to rebuild motors.",
      category: "global",
      originalSource: "Everglades Spark Plug",
      publishedAt: "At the first crack of dawn"
    }
  ];
}

// Helper for fallback narratives when API is unavailable
function getFallbackNarration(title: string, category: string, hydrationLevel: number): any {
  const arrestStories = [
    "Over in Polk County, deputies locked up a fella who tried to pay for a basket of hushpuppies at a drive-thru using an adolescent, live raccoon he claimed was a certified legal coupon. He fought the fry cook with a pool noodle!",
    "Down in Daytona, a local bubba was caught trying to ride a motorized cooler down the center lane of Interstate 95 during rush hour while wearing index cards for shoes and holding a pet opossum named 'Lord Sparky'. He claimed he was fixing to find a Waffle House.",
    "Up in Pasco, they arrested a guy for trying to perform dental surgery on a wild alligator behind a gas station using a pair of rusty barbecue tongs. He claimed the gator had a bad cavity from eating too much key lime pie!",
    "Around Cocoa Beach, a fella wearing nothing but duct tape and a pirate hat climbed a telephone pole to scream at a cloud, claiming it was raining illegal lizards. He threw frozen chicken nuggets at the sheriff's cruiser!",
    "Deep in the swamp, some guy was pulled over on a modified orange riding lawnmower running on pure moonshine. He was racing a turtle and towing a plastic kiddie pool full of swamp gas. Naturally, he resisted with a fishing net."
  ];

  const genericFloridaSayings = [
    "Listen here, brother! This ain't no drill. We got this wild business about " + title + ". Now, CLEETUS says it's because of the full moon over the swamp, but I reckon them city slickers just don't know how to handle high humidity. My gator Tubby is growling like crazy over it!",
    "Hold my cold beverage and watch this, bubba! News reports are screaming about " + title + ". If you asks me, you just gotta throw some hot sauce on it, fire up the fanboat, and let the good times roll! No sense crying over spilled sweet tea.",
    "Whoa chicf, check this out! This wild story got us talking down at the bait shop: " + title + ". Down in the glades, we don't worry about none of that state-wide news. We just put our sunglasses on, check our jorts, and keep on truckin'!",
    "Now look, y'all! I'm five beers deep and completely convinced that " + title + " is the funniest thing that has hit the county since a squirrel got into the generator over at the bait tackle shop. Swamp power is real, brother!"
  ];

  const funnyCloses = [
    "Keep her cranked, keep your jorts dry, and watch out for tail-whips, y'all!",
    "This has been Gary from WGLD-99.1. Remember, if the swamp water don't get ya, the mosquitoes will!",
    "Cleetus is calling, my fanboat is idling, and Tubby is hungry. Swamp radio OUT!",
    "Keep your eyes peeled, your coolers iced, and don't take no wooden nickels from a man with a pet squirrel!"
  ];

  const randomArrest = arrestStories[Math.floor(Math.random() * arrestStories.length)];
  const randomNarration = genericFloridaSayings[Math.min(hydrationLevel, genericFloridaSayings.length - 1)];
  const randomClose = funnyCloses[Math.floor(Math.random() * funnyCloses.length)];

  const soundEffects = ['gator_growl', 'police_siren', 'beer_shatter', 'lawnmower', 'hurricane_thunder'];
  const randomSfx = soundEffects[Math.floor(Math.random() * soundEffects.length)];

  return {
    headlineId: "fallback",
    headlineTitle: title,
    floridaStyleText: randomNarration,
    arrestStory: randomArrest,
    funnyCommentary: randomClose,
    soundEffect: randomSfx,
    hydrationLevel,
    audioBase64: undefined // Triggers Web Speech synthesis on the client side
  };
}


// Vite middleware configuration for Express custom server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Florida Man News Radio] Server is humming beautifully on http://0.0.0.0:${PORT}`);
  });
}

startServer();
