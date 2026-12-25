# Release notes in English

What the app shows when it is in English: the update notice, the “What's new” card after updating, and Settings → See
release notes. `build.py` reads this file next to [CHANGELOG.md](CHANGELOG.md), which is still the full history (in
Spanish, with the **Interno** section for development).

Each version here must say the same as its entry in `CHANGELOG.md`: the same headline (the lines that start with `> `),
the same sections in the same order (**What's new**, **Improvements**, **Fixes**) and the same number of items in each.
If it doesn't, or if the current version has no entry here, the build stops. Versions before 1.0.4, which had no English,
have no entry: the app shows them in Spanish.

## [1.0.4.3] — 2026-12-25

> Bug fixes
>
> Fixes for Fast Workout, privacy messages and Nutrition.

### Fixes
- Fast Workout: the first time, “See the proposal” didn't respond when you tapped it.
- “Privacy and data” messages no longer disappear from the list when you reopen the app: you can see the reply and, if you wrote it
  offline, it is sent once you are back online.
- Nutrition: in the morning, with the app open since the day before, it showed yesterday's food as “Today”.
- Backup: it says “Text copied” only if your phone has copied it.
- On a slow connection, tapping “Send” or “Change password” twice no longer does it twice.
- In landscape and on narrow screens you can reach every option, and exercise tags are shown whole.
- With a screen reader, exercises in lists are announced as buttons.
- If your phone takes a while to open the app, the “StrataFit couldn't start” message goes away by itself once it is ready.

## [1.0.4.2] — 2026-11-28

> Fast Workout
>
> A workout that fits the time you have, and a clearer WOD timer.

### What's new
- Fast Workout, in Workout: tell it how much time you have (10 to 90 min), which muscles you want to train and how much time
  for each, and whether you train at the gym or at home, and the app builds a workout that fits that time, with supersets and
  short rests. “Another option” changes the exercises, and the workout doesn't touch your program.

### Improvements
- WOD timer: before you start, each mode looks the way it will run: a dial with its length for AMRAP, EMOM (split into its
  rounds) and For time, and for Tabata, every work and rest period on a line. Change the numbers with − and + or by typing
  them, and pick the countdown with one tap.

## [1.0.4.1] — 2026-11-27

> Bug fixes
>
> Fixes for what came up while using 1.0.4.

### Fixes
- Terms and privacy: the text that asks you to accept is clearer and more neutral.
- Windows that slide up from the bottom, like “How to do it” during a workout, close when you swipe down, and what is behind
  them no longer moves.

## [1.0.4] — 2026-11-27

> App review
>
> Exercises now have their own 3D figure, there are on-demand workouts, the library has been reviewed exercise by exercise,
> and the app is faster and more careful with your data.

### What's new
- 3D model: all 529 exercises in the library have a 3D figure that performs the whole exercise with its equipment, with
  the working muscles in red (primary) and orange (secondary). It stays still in lists, the day, the workout, and the
  exercise page; tap it and, in “How to do it,” it moves through the exercise (with “Reduce animations,” you get its still
  positions).
- On-Demand Workouts: a new card in Workout with standalone routines to do whenever you like without touching your program.
- Languages: the app is now in English too. It follows your phone's language (English or Spanish), and you can change it
  anytime in Settings → Languages.
- New Legal notice and Privacy policy.
- Your data, in Privacy: export a copy, write to us about privacy, withdraw consent, delete your data, and “Delete account,”
  which deletes the account and everything in it (also in Settings → Account). An account that goes unused for two years is
  deleted automatically.
- Equipment: at the end of each day's Overview, the equipment its exercises need, with their icons. Tap it to see the list
  with the name of each item.
- Redesigned exercise library.
- Performance and security improvements and fixes.

### Improvements
- Library reviewed: every exercise's muscles have been checked, and duplicates (the same exercise under another name) are
  gone. A plan or a saved workout that used one of them still shows it, with the figure and muscles of the one that remains.
- Hyrox distance exercises (sled, farmer's carry, burpee broad jumps) have their meters as the target.
- The button that saves the workout is called “Save workout” (it used to be “Log out”).
- Plain app background: black in the dark theme and very light gray in the light one. In Workout, the day card is taller
  and shows its photo between the name and the numbers, and the exercise library, custom workout, WOD timer, and cardio
  come in tiles, two per row, with their icon on top.
- Supersets, tri-sets, and circuits: each exercise's label says only which one it is and its place (“SUPERSET · 1/2”).
  Neither the label nor the exercise's line repeats the rest anymore (“10 s to the next one,” “Round rest”): it is on each
  set, in the “Rest” column.
- Workout: the “+ Drop set” button below the sets is gone. You still choose a drop set as the exercise's technique.
- “Delete all data” also deletes the sex in your profile and the automatic backups on the phone: what is deleted can't be
  recovered.

### Fixes
- Progress chart: when you pick a point that is a record, “PR” appears next to the figure.
- Library: with a single exercise of your own, “My exercises” said “1 exercises.”
- A program's name (Programs and Profile) looks like the rest of the titles.
- Sign-in: the logo fills its frame.
- Workout: on a rest day you also see the week bar and, when it's time, the deload week notice (with “Skip”) and the
  suggestion to rotate exercises.
- On a small phone (320 px): Settings values that don't fit end in “…” (they used to be cut mid-letter), and so does
  a search box hint, and in My nutrition what scrolls underneath no longer shows through “Set manually.”
- Numbers in the monthly analysis and its PDF, and in Diagnostics, are written like in the rest of the app: decimal point
  and no thousands separator.
