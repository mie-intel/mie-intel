// Refresh the public profile snapshot in Actions using its built-in token.
import { writeFile } from "node:fs/promises";

const user = "mie-intel";
const today = new Date().toISOString().slice(0, 10);
const from = today.slice(0, 4) + "-01-01T00:00:00Z";
const to = today + "T23:59:59Z";
async function query(query, variables) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  const result = await response.json();
  if (result.errors)
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  return result.data.user;
}

const { contributionsCollection } = await query(
  `query($user:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$user) { contributionsCollection(from:$from, to:$to) {
    contributionCalendar { weeks { contributionDays { date contributionCount } } }
  } }
}`,
  { user, from, to },
);
const days = contributionsCollection.contributionCalendar.weeks
  .flatMap((week) => week.contributionDays)
  .filter((day) => day.date >= from.slice(0, 10) && day.date <= today)
  .map((day) => day.contributionCount);
const expected =
  Math.round((Date.parse(today) - Date.parse(from)) / 86400000) + 1;
if (days.length !== expected)
  throw new Error("Incomplete contribution calendar");

const languages = {};
let stars = 0;
let cursor = null;
do {
  const { repositories } = await query(
    `query($user:String!, $cursor:String) {
    user(login:$user) { repositories(first:100, after:$cursor, privacy:PUBLIC, isFork:false, ownerAffiliations:OWNER) {
      nodes { stargazerCount primaryLanguage { name } }
      pageInfo { hasNextPage endCursor }
    } }
  }`,
    { user, cursor },
  );
  for (const repo of repositories.nodes) {
    stars += repo.stargazerCount;
    const name = repo.primaryLanguage?.name;
    if (name) languages[name] = (languages[name] ?? 0) + 1;
  }
  cursor = repositories.pageInfo.hasNextPage
    ? repositories.pageInfo.endCursor
    : null;
} while (cursor);
const snapshot = {
  asOf: today,
  days,
  stars,
  languages: Object.fromEntries(Object.entries(languages).sort()),
};
await writeFile(
  new URL("../data/github.json", import.meta.url),
  JSON.stringify(snapshot) + "\n",
);
