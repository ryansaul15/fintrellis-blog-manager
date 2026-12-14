import { createDatabase } from "./database.js";

const posts = [
  {
    title: "A simpler approach to monthly reporting",
    author: "Maya Joseph",
    date: "2026-12-10",
    content: `Start with the decisions the report needs to support. If a metric never leads to a question or an action, it probably doesn’t need a permanent spot.

For a useful monthly report, group the numbers by the decisions that follow. Revenue and retention can sit together if they drive the same conversation, but a long table of raw activity rarely tells the same story as a short note on what changed.

Try closing the report with two items: the most important change since last month and the decision the team needs to make next. A smaller report makes it easier to find both.`,
  },
  {
    title: "What changes when you shorten onboarding?",
    author: "Jordan Lee",
    date: "2026-12-08",
    content: `The first-run checklist used to ask readers to complete five steps before they could try the product. We moved three of those steps to the point where they first become relevant.

The easiest way to spot a candidate for removal is to ask what happens when someone skips it. If the answer is that they will only need it later, move the prompt there.

You can then review where new users stop and which steps still come up in support conversations. The goal is to help people reach their first useful outcome with the fewest decisions in the way.`,
  },
  {
    title: "Good metrics start with good definitions",
    author: "Priya Shah",
    date: "2026-12-05",
    content: `Agree on what a number means before you agree on what it should do. “Active” can mean opening the product, completing a task, or doing something valuable on a recurring basis.

Write down the event, the time window, and the exclusions. Include a sample case that should count and one that shouldn’t. When someone changes the definition, record when it changed so old reports can still be read correctly.

Good definitions take a little time upfront and save a lot of time when people compare results across teams.`,
  },
  {
    title: "Designing a better empty state",
    author: "Camille Laurent",
    date: "2026-12-03",
    content: `An empty state should explain what belongs on the screen and give the reader one useful next step. It often matters most on the first visit, when the rest of the interface has little to offer.

Match the message to the cause. A new account might need help getting started, while an empty search result calls for a suggestion to change the query. A server error needs a different path entirely.

Review the screen with real examples of those situations. One short line of text can be enough when the action is clear.`,
  },
  {
    title: "Lessons from our first usability interviews",
    author: "Maya Joseph",
    date: "2026-11-28",
    content: `Ask people to tell you about the last time they did the task. Recent behaviour usually gives you a clearer picture than a prediction about what they might do.

During the session, give participants a realistic goal and let them decide where to start. The moments they pause, reread a label, or take a detour are often where the strongest feedback lives.

After the interviews, group observations by task and look for patterns. A repeated misunderstanding is a good starting point for a small, testable change.`,
  },
  {
    title: "Planning a small, steady release cycle",
    author: "Jordan Lee",
    date: "2026-11-24",
    content: `Release planning is easier when every change has a clear stopping point. Choose a small improvement, write down what success looks like, and leave space to react after it ships.

Keep a short record of what went out and where feedback should go. That gives the team a chance to connect what people report with the changes they actually received.

A steady cadence works best when each release stays small enough to review and roll back. Save bigger changes for when the team can give them the attention they need.`,
  },
];

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL before running the seed.");
const db = createDatabase(databaseUrl);

try {
  for (const [index, { date, ...post }] of posts.entries()) {
    const id = `5708c537-ade1-4f4f-981c-${String(index + 1).padStart(12, "0")}`;
    const timestamp = new Date(`${date}T12:00:00.000Z`);
    await db.post.upsert({
      where: { id },
      update: {},
      create: { ...post, id, createdAt: timestamp, updatedAt: timestamp },
    });
  }
  process.stdout.write("Sample posts are ready.\n");
} finally {
  await db.$disconnect();
}
