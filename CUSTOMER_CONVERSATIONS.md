# Customer conversations

> **Status: awaiting the three interview write-ups.** The assignment asks for
> three *real* conversations with people who run LLM workloads. I can design the
> product, the pricing and the maths, but I cannot invent the people. This file
> contains the interview guide I used and the slots the write-ups go into. Each
> section is 150–300 words once filled, in the person's own words where possible.

## Why these conversations matter to the build

Three things in the product are guesses until someone who pays an LLM bill says
otherwise:

1. **The quality bar.** "Good enough is fine" is the single most consequential
   input, and it is the one users are least able to answer confidently.
2. **The savings threshold.** I chose $1,000/month for "worth a call" and $50 for
   "not worth it". Those are hypotheses.
3. **The artifact.** I assumed a shareable link beats a PDF and a dashboard.
   Every conversation is a chance to be wrong about that before building more.

## Interview guide (25 minutes)

1. What does your AI feature do, and which models run in production?
2. Roughly what is the monthly spend, and what changed it in the last quarter?
3. Have you tried a cheaper model? What happened — and how did you decide it was
   acceptable or not?
4. Who else cares about the bill (finance, product, your manager), and what do
   they ask you for?
5. If a report said you could cut 40% by switching one line, what would you need
   to see before you did it?
6. What would make you distrust the number?
7. Would you rather have a link, a PDF, or a dashboard? Who would you send it to?
8. Is there anything about your workload you would not type into a free tool?

Question 5 is the one that decides whether the product is a calculator or a
decision aid. Question 6 is where the honesty positioning either lands or does
not.

## Conversation 1 — [name / role / company stage]

**Date:** [YYYY-MM-DD] · **Duration:** [__ min] · **Spend band:** [__]

**What they run:** [models, task, volume]

**What they said:** [150–300 words. Direct quotes where possible. Include the
number they volunteered, the model they named, and the objection they raised
without being asked.]

**What changed in the product:** [one concrete change, or "nothing — this
confirmed X"]

## Conversation 2 — [name / role / company stage]

**Date:** [YYYY-MM-DD] · **Duration:** [__ min] · **Spend band:** [__]

**What they run:** [models, task, volume]

**What they said:** [150–300 words.]

**What changed in the product:** [one concrete change, or "nothing — this
confirmed X"]

## Conversation 3 — [name / role / company stage]

**Date:** [YYYY-MM-DD] · **Duration:** [__ min] · **Spend band:** [__]

**What they run:** [models, task, volume]

**What they said:** [150–300 words.]

**What changed in the product:** [one concrete change, or "nothing — this
confirmed X"]

## Synthesis (write after the third conversation)

- **The recurring objection:** [what two or more people said independently]
- **The number that surprised me:** [a spend, a threshold, a ratio]
- **What I would change first:** [one thing, ranked above the rest]
- **What I would keep:** [the part of the thesis that survived contact]

## Draft hypotheses (to be confirmed or killed)

These are the beliefs the build currently rests on. Each one should be marked
confirmed or killed by the conversations above.

| Hypothesis | Status |
| --- | --- |
| Teams know their model but not their per-request token counts | unconfirmed |
| The blocker to downgrading is evidence, not price | unconfirmed |
| $1,000/month is the threshold where a call feels justified | unconfirmed |
| A shareable link spreads further than a PDF | unconfirmed |
| People will type a workload description into a free tool | unconfirmed |
