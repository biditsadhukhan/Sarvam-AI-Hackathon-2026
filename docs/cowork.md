# Use Akshara in Indus Cowork

An agent in Cowork can use this app to find hard words, put a message in an Indian language, and check that a simpler version lost nothing.

## 1. Turn the connector on

Make a key:

```bash
openssl rand -hex 32
```

In Vercel, add it to the project as `CONNECTOR_KEY` for Production, marked as sensitive, and deploy again. Anyone with this key can spend the project's Sarvam credits, so share it only with the people who run the agent. To stop everyone, change it.

## 2. Add it in Cowork

Add your own connector with:

- **Name**: Akshara
- **Server address**: `https://sarvam-ai-hackathon-2026.vercel.app/mcp`
- **Sign-in**: a shared key, the one from step 1

Test the connection. It should list three tools. Sarvam may review a new connector before it can be used. Cowork's screens may use other words than these.

## 3. Make the agent

In the Agent Builder, attach the connector and paste these instructions:

```
You help a health education team write messages that villagers understand.

When someone gives you a message and the languages they need, do this for each language:
1. If the message is English, call put_in_language.
2. Call find_hard_words with listener "patient".
3. Reword the message with the easier words. Use short sentences and everyday words. Never change a number, a dose, a name, a date or a condition. If a hard word has no easier one, keep it and say what it means.
4. Call compare_versions with the message exactly as it was given to you, even if it is English, and your new one. Put back everything in may_be_lost and compare again, at most three times.
5. Call find_hard_words on the final version.

Answer with a table: language, final message, its meaning in English, hard words that are left. Below it, list anything that may still be lost. If a tool fails, say so; never present an unchecked message as checked.
End with: "A health worker and a speaker of each language must read this before it is used."

If a message has a patient's name, phone number or prescription, do not use the tools. Ask for a version without it.
```

## 4. Try it

> Make this simple in Hindi and Tamil: "Hypertension is asymptomatic. Take one tablet of the prescribed medicine every morning, and do not discontinue it without consulting the doctor."

Other teams can use the same connector: listener `customer` for insurance messages, `news` for radio bulletins.
