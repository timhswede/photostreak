import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { createTestDb, queryAs } from "./test-db";

const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const otherUserId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const photo = `${userId}/photo.jpg`;
const newPhoto = `${userId}/new-photo.jpg`;
const thumbnail = `${userId}/photo-thumb.jpg`;

let db: PGlite;

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(() => db.close());

// Every test runs in a transaction that gets rolled back. This also keeps
// now() the same for the whole test.
beforeEach(async () => {
  await db.exec("begin");
  await query(
    "insert into auth.users values ($1, 'me@test.com'), ($2, 'other@test.com')",
    [userId, otherUserId],
  );
  await setTimezone("UTC");
  await addFile(photo);
  await addFile(newPhoto);
});

afterEach(() => db.exec("rollback"));

async function query(sql: string, params: unknown[] = []) {
  const { rows } = await db.query<Record<string, unknown>>(sql, params);
  return rows;
}

function asUser(sql: string, params?: unknown[]) {
  return queryAs(db, "authenticated", userId, sql, params);
}

function asVisitor(sql: string) {
  return queryAs(db, "anon", "", sql);
}

function asService(sql: string, params?: unknown[]) {
  return queryAs(db, "service_role", "", sql, params);
}

async function setTimezone(timezone: string | null) {
  await query("update profiles set timezone = $1", [timezone]);
}

async function addFile(name: string) {
  await query(
    "insert into storage.objects values ('photos', $1, now() - interval '2 days')",
    [name],
  );
}

async function addEntry(user: string, daysAgo: number) {
  await query(
    `insert into streak_entries (user_id, entry_date, photo_path)
     values ($1, (now() at time zone 'UTC')::date - $2::int, $3)`,
    [user, daysAgo, `${user}/${daysAgo}.jpg`],
  );
}

async function submitEntry(
  photoPath: string,
  options: { timezone?: string; promptId?: unknown; caption?: string } = {},
) {
  const [row] = await asUser(
    "select submit_entry($1, $2, $3, $4) as old_photo",
    [
      photoPath,
      options.timezone ?? "UTC",
      options.promptId ?? null,
      options.caption ?? null,
    ],
  );
  return row.old_photo;
}

function getEntries() {
  return query(
    "select *, entry_date::text from streak_entries where user_id = $1",
    [userId],
  );
}

async function getDateIn(timezone: string) {
  const [row] = await query(
    "select (now() at time zone $1)::date::text as date",
    [timezone],
  );
  return row.date;
}

describe("streak_stats", () => {
  async function getStats(daysPosted: number[]) {
    for (const daysAgo of daysPosted) await addEntry(userId, daysAgo);
    const [stats] = await asUser("select * from streak_stats()");
    return stats;
  }

  it("starts at zero", async () => {
    const stats = await getStats([]);
    expect(stats).toEqual({
      current_streak: 0,
      longest_streak: 0,
      total_days: 0,
      posted_today: false,
    });
  });

  it("counts days in a row", async () => {
    const stats = await getStats([0, 1, 2]);
    expect(stats).toEqual({
      current_streak: 3,
      longest_streak: 3,
      total_days: 3,
      posted_today: true,
    });
  });

  it("keeps the streak going until today is over", async () => {
    const stats = await getStats([1, 2]);
    expect(stats.current_streak).toBe(2);
    expect(stats.posted_today).toBe(false);
  });

  it("resets after a missed day", async () => {
    const stats = await getStats([2, 3, 4]);
    expect(stats.current_streak).toBe(0);
    expect(stats.longest_streak).toBe(3);
  });

  it("remembers the longest streak", async () => {
    const stats = await getStats([0, 1, 4, 5, 6]);
    expect(stats.current_streak).toBe(2);
    expect(stats.longest_streak).toBe(3);
    expect(stats.total_days).toBe(5);
  });

  it("ignores other users' entries", async () => {
    await addEntry(otherUserId, 0);
    await addEntry(otherUserId, 1);
    const stats = await getStats([0]);
    expect(stats.current_streak).toBe(1);
    expect(stats.total_days).toBe(1);
  });
});

describe("submit_entry", () => {
  it("creates an entry for today", async () => {
    await submitEntry(photo, { caption: "  Sunset  " });

    const entries = await getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].entry_date).toBe(await getDateIn("UTC"));
    expect(entries[0].photo_path).toBe(photo);
    expect(entries[0].caption).toBe("Sunset");
  });

  it("replaces the photo when posting again on the same day", async () => {
    await submitEntry(photo);
    const oldPhoto = await submitEntry(newPhoto);

    const entries = await getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].photo_path).toBe(newPhoto);
    expect(oldPhoto).toBe(photo);
  });

  it("doesn't return a photo that is still in use", async () => {
    // The app deletes the returned photo
    await submitEntry(photo);
    const oldPhoto = await submitEntry(photo);
    expect(oldPhoto).toBeNull();
  });

  it("uses the saved timezone after the user travels", async () => {
    // These two are 25 hours apart, so the date is always different
    await setTimezone("Pacific/Pago_Pago");
    await submitEntry(photo, { timezone: "Pacific/Kiritimati" });

    const [entry] = await getEntries();
    expect(entry.entry_date).toBe(await getDateIn("Pacific/Pago_Pago"));
  });

  it("rejects a photo that wasn't uploaded", async () => {
    await expect(submitEntry(`${userId}/missing.jpg`)).rejects.toThrow(
      "Photo not found",
    );
  });

  it("rejects another user's photo", async () => {
    const otherPhoto = `${otherUserId}/photo.jpg`;
    await addFile(otherPhoto);
    await expect(submitEntry(otherPhoto)).rejects.toThrow("Photo not found");
  });

  it("only accepts today's prompt", async () => {
    await query("insert into prompts (prompt_text) values ('Red'), ('Blue')");
    const [today] = await query(
      "select id from prompt_for((now() at time zone 'UTC')::date)",
    );
    const [other] = await query("select id from prompts where id <> $1", [
      today.id,
    ]);

    await expect(submitEntry(photo, { promptId: other.id })).rejects.toThrow(
      "Today's prompt has changed",
    );

    await submitEntry(photo, { promptId: today.id });
    const [entry] = await getEntries();
    expect(entry.prompt_id).toBe(today.id);
  });

  it("rejects captions over 500 characters", async () => {
    await submitEntry(photo, { caption: "a".repeat(500) });
    await expect(
      submitEntry(photo, { caption: "a".repeat(501) }),
    ).rejects.toThrow("streak_entries_caption_length");
  });
});

describe("user_today", () => {
  async function getToday() {
    const [row] = await asUser("select user_today()::text as today");
    return row.today;
  }

  async function scheduleSwitch(switchesIn: string) {
    await query(
      `update profiles
       set timezone = 'Pacific/Pago_Pago',
           pending_timezone = 'Pacific/Kiritimati',
           pending_effective_at = now() + $1::interval`,
      [switchesIn],
    );
  }

  it("returns the date in the user's timezone", async () => {
    await setTimezone("Pacific/Kiritimati");
    expect(await getToday()).toBe(await getDateIn("Pacific/Kiritimati"));

    await setTimezone("Pacific/Pago_Pago");
    expect(await getToday()).toBe(await getDateIn("Pacific/Pago_Pago"));
  });

  it("returns null if the user has no timezone yet", async () => {
    await setTimezone(null);
    expect(await getToday()).toBeNull();
  });

  it("keeps the old timezone until the switch", async () => {
    await scheduleSwitch("1 minute");
    expect(await getToday()).toBe(await getDateIn("Pacific/Pago_Pago"));
  });

  it("uses the new timezone after the switch", async () => {
    await scheduleSwitch("-1 minute");
    expect(await getToday()).toBe(await getDateIn("Pacific/Kiritimati"));
  });
});

describe("sync_timezone", () => {
  async function syncTimezone(timezone: string) {
    const [row] = await asUser("select * from sync_timezone($1)", [timezone]);
    return row;
  }

  it("saves the first timezone right away", async () => {
    await setTimezone(null);
    const result = await syncTimezone("Asia/Tokyo");
    expect(result.current_timezone).toBe("Asia/Tokyo");
    expect(result.next_timezone).toBeNull();
  });

  it("waits until midnight to change timezone", async () => {
    await setTimezone("Asia/Tokyo");
    const result = await syncTimezone("America/New_York");
    expect(result.current_timezone).toBe("Asia/Tokyo");
    expect(result.next_timezone).toBe("America/New_York");

    const [midnight] = await query(
      `select ((now() at time zone 'Asia/Tokyo')::date + 1)::timestamp
         at time zone 'Asia/Tokyo' as time`,
    );
    expect(result.next_timezone_at).toEqual(midnight.time);
  });

  it("cancels the change if the user goes back", async () => {
    await syncTimezone("Asia/Tokyo");
    const result = await syncTimezone("UTC");
    expect(result.current_timezone).toBe("UTC");
    expect(result.next_timezone).toBeNull();
  });

  it("saves the new timezone once the switch has happened", async () => {
    await syncTimezone("Asia/Tokyo");
    await query(
      `update profiles set pending_effective_at = now() - interval '1 minute'
       where id = $1`,
      [userId],
    );
    const result = await syncTimezone("Asia/Tokyo");
    expect(result.current_timezone).toBe("Asia/Tokyo");
    expect(result.next_timezone).toBeNull();
  });

  it("rejects an unknown timezone", async () => {
    await expect(syncTimezone("Mars/Olympus")).rejects.toThrow(
      "Unknown timezone",
    );
  });
});

describe("prompt_for", () => {
  it("goes through every prompt before repeating", async () => {
    await query(
      "insert into prompts (prompt_text) values ('Red'), ('Blue'), ('Green')",
    );

    const prompts = [];
    for (let day = 1; day <= 6; day++) {
      const [prompt] = await asUser("select * from prompt_for($1)", [
        `2026-12-0${day}`,
      ]);
      prompts.push(prompt.prompt_text);
    }

    const firstRound = prompts.slice(0, 3);
    const secondRound = prompts.slice(3);
    expect([...firstRound].sort()).toEqual(["Blue", "Green", "Red"]);
    expect(secondRound).toEqual(firstRound);
  });

  it("returns nothing if there are no prompts", async () => {
    const prompts = await asUser("select * from prompt_for('2026-12-01')");
    expect(prompts).toEqual([]);
  });
});

describe("thumbnails", () => {
  async function startThumbnail() {
    const [row] = await asService("select start_thumbnail($1) as started", [
      photo,
    ]);
    return row.started;
  }

  async function saveThumbnail() {
    await asService("update streak_entries set thumb_path = $1", [thumbnail]);
  }

  function getPending() {
    return asService("select photo_path from pending_thumbnails() photo_path");
  }

  it("stops retrying after three attempts", async () => {
    await submitEntry(photo);
    expect(await startThumbnail()).toBe(true);
    expect(await startThumbnail()).toBe(true);
    expect(await getPending()).toEqual([{ photo_path: photo }]);

    expect(await startThumbnail()).toBe(true);
    expect(await getPending()).toEqual([]);
    expect(await startThumbnail()).toBeNull();
  });

  it("skips photos that already have a thumbnail", async () => {
    await submitEntry(photo);
    await saveThumbnail();
    expect(await getPending()).toEqual([]);
    expect(await startThumbnail()).toBeNull();
  });

  it("needs a new thumbnail when the photo is replaced", async () => {
    await submitEntry(photo);
    await startThumbnail();
    await saveThumbnail();
    await submitEntry(newPhoto);

    const [entry] = await getEntries();
    expect(entry.thumb_path).toBeNull();
    expect(entry.thumb_attempts).toBe(0);
  });

  it("keeps the thumbnail when the caption is edited", async () => {
    await submitEntry(photo);
    await saveThumbnail();
    await asUser("update streak_entries set caption = 'New caption'");

    const [entry] = await getEntries();
    expect(entry.thumb_path).toBe(thumbnail);
  });
});

describe("orphaned_photos", () => {
  function getOrphans() {
    return asService("select name from orphaned_photos() name");
  }

  it("finds photos that nothing uses", async () => {
    await submitEntry(photo);
    expect(await getOrphans()).toEqual([{ name: newPhoto }]);
  });

  it("keeps thumbnails and avatars that are in use", async () => {
    const avatar = `${userId}/avatar-cccccccc-cccc-4ccc-8ccc-cccccccccccc.jpg`;
    await addFile(thumbnail);
    await addFile(avatar);
    await submitEntry(photo);
    await query("update streak_entries set thumb_path = $1", [thumbnail]);
    await asUser("update profiles set avatar_path = $1", [avatar]);

    expect(await getOrphans()).toEqual([{ name: newPhoto }]);
  });

  it("leaves recent uploads alone", async () => {
    await query("update storage.objects set created_at = now()");
    expect(await getOrphans()).toEqual([]);
  });
});

describe("permissions", () => {
  it("creates a profile on sign up", async () => {
    const profiles = await asUser("select id, username from profiles");
    expect(profiles).toEqual([{ id: userId, username: "me@test.com" }]);
  });

  it("can't edit another user's entry", async () => {
    await addEntry(otherUserId, 0);
    const updated = await asUser(
      "update streak_entries set caption = 'hi' returning id",
    );
    expect(updated).toEqual([]);
  });

  it("can't delete another user's entry", async () => {
    await addEntry(otherUserId, 0);
    const deleted = await asUser("delete from streak_entries returning id");
    expect(deleted).toEqual([]);
  });

  it("can't upload to another user's folder", async () => {
    await expect(
      asUser("insert into storage.objects values ('photos', $1)", [
        `${otherUserId}/photo.jpg`,
      ]),
    ).rejects.toThrow("row-level security");
  });

  it("can't delete another user's photo", async () => {
    const otherPhoto = `${otherUserId}/photo.jpg`;
    await addFile(otherPhoto);
    const deleted = await asUser(
      "delete from storage.objects where name = $1 returning name",
      [otherPhoto],
    );
    expect(deleted).toEqual([]);
  });

  it("can't add an entry for a past day", async () => {
    await expect(
      asUser(
        `insert into streak_entries (user_id, entry_date, photo_path)
         values ($1, '2020-01-01', $2)`,
        [userId, photo],
      ),
    ).rejects.toThrow("row-level security");
  });

  it.each([
    "update streak_entries set entry_date = '2020-01-01'",
    "update streak_entries set photo_path = 'x'",
    "update streak_entries set thumb_path = 'x'",
    "update profiles set timezone = 'Asia/Tokyo'",
    "select start_thumbnail('x')",
    "select pending_thumbnails()",
    "select orphaned_photos()",
  ])("can't run %s", async (sql) => {
    await expect(asUser(sql)).rejects.toThrow("permission denied");
  });

  it("hides entries from visitors", async () => {
    await submitEntry(photo);
    const entries = await asVisitor("select * from streak_entries");
    expect(entries).toEqual([]);
  });

  it.each([
    "select submit_entry('x', 'UTC')",
    "select sync_timezone('UTC')",
    "select streak_stats()",
  ])("visitors can't run %s", async (sql) => {
    await expect(asVisitor(sql)).rejects.toThrow("permission denied");
  });
});
