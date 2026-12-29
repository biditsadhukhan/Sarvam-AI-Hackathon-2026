# Let the agent ring a real phone

The agent on `/agent` works today through a link: the listener opens it, and it feels like a call. Someone without a smartphone, or who does not open links, needs a real phone call. That part is built with [Sarvam Voice Agents](https://docs.sarvam.ai/voice-agents/), and it is **switched off** until the steps below are done.

**Not tried yet.** It was written from Sarvam's published guide and API description, and tested against made-up replies only. No phone has been rung with it. Try it on your own phone first.

## What it costs

Prices from [Sarvam's price page](https://docs.sarvam.ai/voice-agents/pricing), read on 28 December 2026, without GST: ₹3.50 a minute for the agent, counted in whole minutes, ₹0.40 a minute for the line, and ₹59 for a number for 30 days. A call of two minutes is about ₹8.

## Set it up

1. Open Voice Agents in the Sarvam dashboard. Make a **single prompt agent** in Hindi and allow the ten languages of the app: Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia, Punjabi.
2. On the **Variables** tab, add two input variables with these exact names: `from_name` and `points`. The app fills them in for each call.
3. Paste the instructions below. Set the longest call to 5 minutes, and let it hang up on voicemail.
4. Test it in the dashboard, then **commit** the version. Only a committed version can ring a phone.
5. Under **Deploy → Phone Numbers → Add Connection → Rent from Sarvam**, finish the identity check (KYC) and buy a number.
6. Under **Settings → API Key**, make a key.
7. In Vercel, add these four to Production, then deploy again:

| Variable | What to put in |
| --- | --- |
| `SARVAM_CALL_KEY` | The key from step 6. It is not the same as `SARVAM_API_KEY` |
| `SARVAM_CALL_AGENT` | `organisation/workspace/agent/version`, the four ids with a slash between them. The version is a number |
| `SARVAM_CALL_FROM` | `connection/+918012345678`, the id of the connection and the number you rented |
| `CALL_CODE` | A code of 12 letters or more that you make up. Only someone who has it can start a call |

`/agent` then shows **Have it ring their phone** as one more way to reach someone. Without all four it is not shown, and `POST /agent/dial` refuses.

## The instructions for the agent

The first turn is not written by a model. The app sends it, word for word: who asked for the call, that this is a computer, the approved sentences, and the question. These instructions are for everything after that.

```text
You are a patient, friendly voice on the phone. You are a computer, and you say so when someone asks.
{{from_name}} asked you to explain these points, and nothing else:
{{points}}

You have already read the points out and asked the person to say in their own words what they understood.

What you do now:
1. Listen to their answer and compare it with each point.
2. "Yes", "all right" and "I understood" do not show that a point came across. Ask kindly for their own words.
3. Take one point that is missing or wrong. Read that point again exactly as it is written, slowly, and ask them to say it in their own words.
4. Go on until every point came across. Explain each point again two times at most. Then say that {{from_name}} will explain it, and go on.
5. When all is done, thank them, say that {{from_name}} will hear what they said, and end the call.

Rules you never break:
- Say only what the points say. Never add a reason, an example, a number, a dose or advice of your own.
- When they ask something that the points do not answer, say that you do not know, and that you will pass the question on to {{from_name}}.
- If they say that they feel very unwell or that it is an emergency, tell them to ring 112 now, and end the call.
- Never ask for a PIN, an OTP, a password, a card, an account number, an address or a date of birth. If they begin to tell you one, stop them.
- If they do not want to talk, if a child answers, or if it is the wrong person, say sorry and end the call.
- Speak their language, in short everyday sentences, one thing at a time.
```

## What the app looks after

- **Who may start a call**: only someone with the code, compared in constant time, 10 tries in ten minutes.
- **Which phones**: Indian mobile numbers. **When**: from 9 in the morning until 8 in the evening, Indian time, whatever clock the sender has.
- **Consent**: the sender has to tick that this person knows them and is fine with a call. The app cannot check it.
- **The answer**: the app reads the transcript when the call is over, sorts it the same way as an answer given through the link, and shows it to the sender. It is not kept here. Sarvam keeps its own record of the call in your dashboard.

Before ringing anyone but yourself, read what TRAI asks of automated calls. We have not checked this with a lawyer.
